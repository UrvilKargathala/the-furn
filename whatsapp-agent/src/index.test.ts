import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { serve } from "@hono/node-server";
import { config } from "./config.js";
import { app, createApp, WEBHOOK_MAX_BODY_BYTES } from "./index.js";
import type { Inbound } from "./meta.js";

const TEST_SECRET = "test-webhook-app-secret";
const TEST_VERIFY_TOKEN = "test-webhook-verify-token";

let originalSecret: string;
let originalVerifyToken: string;

beforeEach(() => {
  originalSecret = config.meta.appSecret;
  originalVerifyToken = config.meta.verifyToken;
  config.meta.appSecret = TEST_SECRET;
  config.meta.verifyToken = TEST_VERIFY_TOKEN;
});

afterEach(() => {
  config.meta.appSecret = originalSecret;
  config.meta.verifyToken = originalVerifyToken;
});

const sign = (body: string, secret = TEST_SECRET) =>
  `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

function startTestServer() {
  return new Promise<{ server: ReturnType<typeof serve>; port: number }>((resolve) => {
    const server = serve({ fetch: app.fetch, port: 0, hostname: "127.0.0.1" }, (info: AddressInfo) => {
      resolve({ server, port: info.port });
    });
  });
}

function closeServer(server: ReturnType<typeof serve>) {
  return new Promise<void>((resolve, reject) => {
    if ("closeAllConnections" in server && typeof server.closeAllConnections === "function") {
      server.closeAllConnections();
    }
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

test("POST /webhook returns 413 when Content-Length exceeds WEBHOOK_MAX_BODY_BYTES", async () => {
  const oversized = "x".repeat(WEBHOOK_MAX_BODY_BYTES + 1);
  const res = await app.request("/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(oversized)),
      "X-Hub-Signature-256": sign(oversized),
    },
    body: oversized,
  });

  assert.equal(res.status, 413);
  assert.equal(await res.text(), "payload too large");
});

test("POST /webhook returns 413 for chunked body exceeding WEBHOOK_MAX_BODY_BYTES without reading remaining chunks", async () => {
  let chunksPulled = 0;
  const chunkSize = 64 * 1024;
  const maxChunksBeforeLimit = Math.floor(WEBHOOK_MAX_BODY_BYTES / chunkSize) + 2;
  const totalChunks = maxChunksBeforeLimit + 10;

  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (chunksPulled >= totalChunks) {
        controller.close();
        return;
      }
      chunksPulled++;
      controller.enqueue(new Uint8Array(chunkSize).fill(0x41));
    },
  });

  const req = new Request("http://localhost/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Transfer-Encoding": "chunked",
      "X-Hub-Signature-256": `sha256=${"a".repeat(64)}`,
    },
    body: stream,
    // @ts-expect-error Node fetch requires duplex for ReadableStream request bodies
    duplex: "half",
  });

  const res = await app.fetch(req);
  assert.equal(res.status, 413);
  assert.equal(await res.text(), "payload too large");
  assert.ok(chunksPulled <= maxChunksBeforeLimit, `expected stream to stop early, pulled ${chunksPulled} chunks`);
});

test("POST /webhook returns 401 without buffering when X-Hub-Signature-256 is missing, malformed, or appSecret is unset", async () => {
  const cases: Array<{ label: string; header?: string; secret?: string }> = [
    { label: "missing header" },
    { label: "wrong prefix", header: `sha1=${"a".repeat(64)}` },
    { label: "non-hex digest", header: `sha256=${"g".repeat(64)}` },
    { label: "short digest", header: "sha256=deadbeef" },
    { label: "unset appSecret", header: `sha256=${"a".repeat(64)}`, secret: "" },
  ];

  for (const tc of cases) {
    config.meta.appSecret = tc.secret ?? TEST_SECRET;
    let bodyRead = false;
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          bodyRead = true;
          controller.enqueue(new TextEncoder().encode('{"entry":[]}'));
          controller.close();
        },
      },
      { highWaterMark: 0 },
    );

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Content-Length": "12",
    };
    if (tc.header !== undefined) headers["X-Hub-Signature-256"] = tc.header;

    const req = new Request("http://localhost/webhook", {
      method: "POST",
      headers,
      body: stream,
      // @ts-expect-error Node fetch requires duplex for ReadableStream request bodies
      duplex: "half",
    });

    const res = await app.fetch(req);
    assert.equal(res.status, 401, `expected 401 for ${tc.label}`);
    assert.equal(await res.text(), "bad signature");
    assert.equal(bodyRead, false, `expected body stream not to be pulled for ${tc.label}`);
    assert.equal(req.bodyUsed, false, `expected req.bodyUsed to remain false for ${tc.label}`);
  }
});

test("POST /webhook returns 401 when X-Hub-Signature-256 has valid format but wrong HMAC", async () => {
  const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
  const res = await app.request("/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body)),
      "X-Hub-Signature-256": sign(body, "wrong-secret"),
    },
    body,
  });

  assert.equal(res.status, 401);
  assert.equal(await res.text(), "bad signature");
});

test("POST /webhook returns 200 and dispatches valid signed payloads", async () => {
  const received: Inbound[] = [];
  const testApp = createApp(async (m) => {
    received.push(m);
  });

  const payload = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [{ wa_id: "919876543210", profile: { name: "Asha" } }],
              messages: [{ id: "wamid.1", from: "919876543210", type: "text", text: { body: "Hi" } }],
            },
          },
        ],
      },
    ],
  });

  const res = await testApp.request("/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(payload)),
      "X-Hub-Signature-256": sign(payload),
    },
    body: payload,
  });

  assert.equal(res.status, 200);
  assert.equal(await res.text(), "ok");
  assert.equal(received.length, 1);
  assert.equal(received[0].id, "wamid.1");
  assert.equal(received[0].from, "919876543210");
  assert.equal(received[0].text, "Hi");
});

test("POST /webhook accepts a genuine delivery as large as Meta may send (3 MB)", async () => {
  const received: Inbound[] = [];
  const testApp = createApp(async (m) => { received.push(m); });
  const wrap = (body: string) =>
    JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ id: "wamid.big", from: "919876543210", type: "text", text: { body } }] } }] }] });
  const payload = wrap("x".repeat(3_000_000 - wrap("").length));
  assert.equal(Buffer.byteLength(payload), 3_000_000);

  const res = await testApp.request("/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": "3000000", "X-Hub-Signature-256": sign(payload) },
    body: payload,
  });
  assert.equal(res.status, 200);
  assert.equal(received.length, 1);
});

test("live HTTP server rejects 10 MiB streaming POST /webhook with 413 before second chunk is written", async () => {
  const { server, port } = await startTestServer();
  try {
    const totalBytes = 10 * 1024 * 1024;
    const chunk = Buffer.alloc(totalBytes / 2, 0x41);

    const result = await new Promise<{ status: number; body: string; secondChunkSent: boolean }>((resolve, reject) => {
      let settled = false;
      let respondedEarly = false;
      let secondChunkSent = false;
      let timer: NodeJS.Timeout | undefined;

      const finish = (value: { status: number; body: string; secondChunkSent: boolean }) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        req.destroy();
        resolve(value);
      };

      const req = http.request(
        {
          host: "127.0.0.1",
          port,
          path: "/webhook",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": String(totalBytes),
          },
        },
        (res) => {
          respondedEarly = true;
          if (timer) clearTimeout(timer);
          let body = "";
          res.setEncoding("utf8");
          res.on("data", (d) => { body += d; });
          res.on("end", () => finish({ status: res.statusCode ?? 0, body, secondChunkSent }));
          res.on("close", () => finish({ status: res.statusCode ?? 0, body, secondChunkSent }));
        },
      );

      req.on("error", (err) => {
        if (!respondedEarly && !settled) {
          settled = true;
          if (timer) clearTimeout(timer);
          reject(err);
        }
      });

      req.write(chunk, () => {
        if (respondedEarly || settled) return;
        timer = setTimeout(() => {
          if (!respondedEarly && !settled) {
            secondChunkSent = true;
            req.write(chunk, () => req.end());
          }
        }, 200);
      });
    });

    assert.equal(result.status, 413);
    assert.equal(result.body, "payload too large");
    assert.equal(result.secondChunkSent, false);
  } finally {
    await closeServer(server);
  }
});

test("GET /health and GET /webhook keep existing behavior", async () => {
  const healthRes = await app.request("/health");
  assert.equal(healthRes.status, 200);
  assert.equal(await healthRes.text(), "ok");

  const okVerify = await app.request(
    `/webhook?hub.mode=subscribe&hub.verify_token=${TEST_VERIFY_TOKEN}&hub.challenge=hello-123`,
  );
  assert.equal(okVerify.status, 200);
  assert.equal(await okVerify.text(), "hello-123");

  const badVerify = await app.request("/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=hello-123");
  assert.equal(badVerify.status, 403);
  assert.equal(await badVerify.text(), "forbidden");
});

test("POST /webhook serializes concurrent requests from the same phone and caps global concurrency", async () => {
  let samePhoneInFlight = 0;
  let maxSamePhoneInFlight = 0;
  let globalInFlight = 0;
  let maxGlobalInFlight = 0;
  const samePhoneOrder: string[] = [];

  let completed = 0;
  const totalExpected = 10 + 6;
  let resolveDone!: () => void;
  const allDone = new Promise<void>((r) => { resolveDone = r; });

  const testApp = createApp(async (m) => {
    globalInFlight++;
    maxGlobalInFlight = Math.max(maxGlobalInFlight, globalInFlight);
    if (m.from === "919900000001") {
      samePhoneInFlight++;
      maxSamePhoneInFlight = Math.max(maxSamePhoneInFlight, samePhoneInFlight);
    }
    await new Promise((r) => setTimeout(r, 15));
    if (m.from === "919900000001") {
      samePhoneOrder.push(m.id);
      samePhoneInFlight--;
    }
    globalInFlight--;
    completed++;
    if (completed === totalExpected) resolveDone();
  }, { maxGlobal: 4 });

  const sendMsg = (from: string, id: string, bodyText: string) => {
    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [{ changes: [{ value: {
        contacts: [{ wa_id: from, profile: { name: "TestUser" } }],
        messages: [{ id, from, type: "text", text: { body: bodyText } }],
      } }] }],
    });
    return testApp.request("/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": String(Buffer.byteLength(payload)),
        "X-Hub-Signature-256": sign(payload),
      },
      body: payload,
    });
  };

  const requests: Array<Response | Promise<Response>> = [];
  for (let i = 1; i <= 10; i++) {
    requests.push(sendMsg("919900000001", `wamid.same.${i}`, "x".repeat(301)));
  }
  for (let i = 2; i <= 7; i++) {
    requests.push(sendMsg(`91990000000${i}`, `wamid.other.${i}`, "hello"));
  }

  const responses = await Promise.all(requests);
  for (const res of responses) assert.equal(res.status, 200);

  await allDone;

  assert.equal(maxSamePhoneInFlight, 1, "same-phone messages must execute serially");
  assert.ok(maxGlobalInFlight <= 4, `expected global concurrency <= 4, got ${maxGlobalInFlight}`);
  assert.deepEqual(
    samePhoneOrder,
    Array.from({ length: 10 }, (_, idx) => `wamid.same.${idx + 1}`),
  );
});
