import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/contact/route";
import {
  RATE_LIMIT_MAX,
  getClientIp,
  isAllowedOrigin,
  resetInMemoryRateLimitStore,
} from "../app/api/contact/protection";

type FetchCall = { url: string; init?: RequestInit };

const VALID_CLIENT_BODY = {
  kind: "client",
  name: "Aarav Patel",
  phone: "+919999999999",
  email: "aarav@example.com",
  state: "Gujarat",
  city: "Surat",
  type: "Modular kitchen",
  budget: "10-20",
  message: "Looking for a modular kitchen.",
};

const VALID_VENDOR_BODY = {
  kind: "vendor",
  name: "Meera Shah",
  phone: "+919888888888",
  firm: "Shah Timber Pvt Ltd",
  supplies: "Plywood & boards",
  message: "Wholesale plywood catalogue.",
};

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://www.thefurn.co/api/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/contact protection & delivery", () => {
  const originalFetch = globalThis.fetch;
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    "MODUSYS_WEBHOOK_URL",
    "THEFURN_WEBHOOK_SECRET",
    "RESEND_API_KEY",
    "CONTACT_TO_EMAIL",
    "VENDOR_TO_EMAIL",
    "TURNSTILE_SECRET_KEY",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "ALLOWED_ORIGINS",
    "VERCEL_URL",
    "NEXT_PUBLIC_SITE_URL",
  ];

  let fetchCalls: FetchCall[] = [];

  beforeEach(() => {
    resetInMemoryRateLimitStore();
    fetchCalls = [];
    for (const k of envKeys) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    process.env.MODUSYS_WEBHOOK_URL = "https://crm.example.test/webhook";
    process.env.THEFURN_WEBHOOK_SECRET = "test-webhook-secret";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.CONTACT_TO_EMAIL = "info@thefurn.co";

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      fetchCalls.push({ url, init });
      if (url === "https://crm.example.test/webhook") {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (url === "https://api.resend.com/emails") {
        return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
      }
      if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
        const params = new URLSearchParams(String(init?.body ?? ""));
        const token = params.get("response");
        return new Response(JSON.stringify({ success: token === "valid-token" }), { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  it("extracts client IP from x-forwarded-for first hop or x-real-ip", () => {
    const req1 = makeRequest({}, { "x-forwarded-for": "203.0.113.10, 10.0.0.1" });
    assert.equal(getClientIp(req1), "203.0.113.10");

    const req2 = makeRequest({}, { "x-real-ip": "198.51.100.7" });
    assert.equal(getClientIp(req2), "198.51.100.7");

    const req3 = makeRequest({});
    assert.equal(getClientIp(req3), "unknown");
  });

  it("allows valid client and vendor submissions and dispatches to Modusys and Resend", async () => {
    const clientRes = await POST(
      makeRequest(VALID_CLIENT_BODY, {
        "x-forwarded-for": "203.0.113.1",
        origin: "https://www.thefurn.co",
      }),
    );
    assert.equal(clientRes.status, 200);
    assert.deepEqual(await clientRes.json(), { ok: true });
    assert.equal(fetchCalls.filter((c) => c.url === "https://crm.example.test/webhook").length, 1);
    assert.equal(fetchCalls.filter((c) => c.url === "https://api.resend.com/emails").length, 1);

    const vendorRes = await POST(
      makeRequest(VALID_VENDOR_BODY, {
        "x-forwarded-for": "203.0.113.2",
        origin: "https://thefurn.co",
      }),
    );
    assert.equal(vendorRes.status, 200);
    assert.deepEqual(await vendorRes.json(), { ok: true });
    assert.equal(fetchCalls.filter((c) => c.url === "https://crm.example.test/webhook").length, 2);
    assert.equal(fetchCalls.filter((c) => c.url === "https://api.resend.com/emails").length, 2);
  });

  it("quietly drops honeypot submissions without calling Modusys or Resend", async () => {
    const res = await POST(
      makeRequest({ ...VALID_CLIENT_BODY, company: "Spam Bot LLC" }, { "x-forwarded-for": "203.0.113.3" }),
    );
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(fetchCalls.length, 0);
  });

  it("enforces per-IP rate limiting with HTTP 429 and Retry-After before calling outbound APIs", async () => {
    const ip = "203.0.113.50";
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      const res = await POST(makeRequest(VALID_CLIENT_BODY, { "x-forwarded-for": ip }));
      assert.equal(res.status, 200, `Request ${i + 1} should succeed`);
    }

    const callsBeforeBlock = fetchCalls.length;
    assert.equal(callsBeforeBlock, RATE_LIMIT_MAX * 2); // Modusys + Resend per request

    // Burst beyond limit must return 429 with Retry-After and make zero outbound calls
    for (let i = 0; i < 5; i++) {
      const res = await POST(makeRequest(VALID_CLIENT_BODY, { "x-forwarded-for": ip }));
      assert.equal(res.status, 429);
      const retryAfter = Number(res.headers.get("Retry-After"));
      assert.ok(Number.isFinite(retryAfter) && retryAfter > 0, "Retry-After header must be positive seconds");
      const body = (await res.json()) as { error: string; retryAfter: number };
      assert.equal(body.error, "rate_limited");
      assert.ok(body.retryAfter > 0);
    }

    assert.equal(fetchCalls.length, callsBeforeBlock, "Rate-limited requests must not invoke Modusys or Resend");

    // A different IP should still be allowed
    const otherIpRes = await POST(makeRequest(VALID_CLIENT_BODY, { "x-forwarded-for": "203.0.113.51" }));
    assert.equal(otherIpRes.status, 200);
  });

  it("does not count rejected forms towards the enquiry limit", async () => {
    const headers = { "x-forwarded-for": "203.0.113.52" };
    for (let i = 0; i < 10; i++) {
      const res = await POST(makeRequest({ ...VALID_CLIENT_BODY, phone: "123" }, headers));
      assert.equal(res.status, 422, `Mistyped form ${i + 1} should show the form error`);
    }
    // The corrected form still goes through, and all 5 enquiries are still available
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      assert.equal((await POST(makeRequest(VALID_CLIENT_BODY, headers))).status, 200);
    }
    assert.equal((await POST(makeRequest(VALID_CLIENT_BODY, headers))).status, 429);
  });

  it("still stops a flood of invalid requests", async () => {
    const headers = { "x-forwarded-for": "203.0.113.53" };
    for (let i = 0; i < 30; i++) {
      assert.equal((await POST(makeRequest({ name: "" }, headers))).status, 422);
    }
    const res = await POST(makeRequest({ name: "" }, headers));
    assert.equal(res.status, 429);
    assert.ok(Number(res.headers.get("Retry-After")) > 0);
    assert.equal(fetchCalls.length, 0);
  });

  it("uses Upstash Redis REST API when configured and falls back gracefully on error", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "upstash-secret";

    let upstashBlocked = true;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      fetchCalls.push({ url, init });
      if (url === "https://redis.upstash.test") {
        if (upstashBlocked) {
          return new Response(JSON.stringify({ result: [0, 420] }), { status: 200 });
        }
        return new Response("Internal error", { status: 500 });
      }
      if (url === "https://crm.example.test/webhook") {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (url === "https://api.resend.com/emails") {
        return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const blockedRes = await POST(makeRequest(VALID_CLIENT_BODY, { "x-forwarded-for": "203.0.113.80" }));
    assert.equal(blockedRes.status, 429);
    assert.equal(blockedRes.headers.get("Retry-After"), "420");
    assert.equal(fetchCalls.filter((c) => c.url === "https://crm.example.test/webhook").length, 0);

    // On Upstash 500 error, should fall back to in-memory limiter and allow the first request
    upstashBlocked = false;
    const fallbackRes = await POST(makeRequest(VALID_CLIENT_BODY, { "x-forwarded-for": "203.0.113.81" }));
    assert.equal(fallbackRes.status, 200);
  });

  it("rejects cross-site Origin headers with HTTP 403", async () => {
    const evilReq = makeRequest(VALID_CLIENT_BODY, {
      "x-forwarded-for": "203.0.113.60",
      origin: "https://evil.example",
    });
    assert.equal(isAllowedOrigin(evilReq), false);

    const res = await POST(evilReq);
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { error: "forbidden_origin" });
    assert.equal(fetchCalls.length, 0);

    const crossSiteFetch = makeRequest(VALID_CLIENT_BODY, {
      "x-forwarded-for": "203.0.113.61",
      "sec-fetch-site": "cross-site",
    });
    const res2 = await POST(crossSiteFetch);
    assert.equal(res2.status, 403);
    assert.equal(fetchCalls.length, 0);
  });

  it("enforces Cloudflare Turnstile verification when TURNSTILE_SECRET_KEY is configured", async () => {
    process.env.TURNSTILE_SECRET_KEY = "turnstile-secret";

    // Missing token -> 400
    const missingRes = await POST(
      makeRequest(VALID_CLIENT_BODY, { "x-forwarded-for": "203.0.113.70" }),
    );
    assert.equal(missingRes.status, 400);
    assert.deepEqual(await missingRes.json(), { error: "bot_verification_required" });
    assert.equal(fetchCalls.length, 0);

    // Invalid token -> 403
    const invalidRes = await POST(
      makeRequest(
        { ...VALID_CLIENT_BODY, turnstileToken: "bad-token" },
        { "x-forwarded-for": "203.0.113.71" },
      ),
    );
    assert.equal(invalidRes.status, 403);
    assert.deepEqual(await invalidRes.json(), { error: "bot_verification_failed" });
    assert.equal(fetchCalls.filter((c) => c.url === "https://crm.example.test/webhook").length, 0);
    assert.equal(fetchCalls.filter((c) => c.url === "https://api.resend.com/emails").length, 0);

    // Valid token -> 200
    const validRes = await POST(
      makeRequest(
        { ...VALID_CLIENT_BODY, turnstileToken: "valid-token" },
        { "x-forwarded-for": "203.0.113.72" },
      ),
    );
    assert.equal(validRes.status, 200);
    assert.deepEqual(await validRes.json(), { ok: true });
    assert.equal(fetchCalls.filter((c) => c.url === "https://crm.example.test/webhook").length, 1);
    assert.equal(fetchCalls.filter((c) => c.url === "https://api.resend.com/emails").length, 1);
  });
});
