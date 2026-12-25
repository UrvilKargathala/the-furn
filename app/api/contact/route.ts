import { createHmac, randomUUID } from "node:crypto";
import { budgets, enquiryTypes, supplyTypes } from "../../content/site";
import { checkRateLimit, getClientIp, isAllowedOrigin, REQUEST_LIMIT_MAX, verifyTurnstile } from "./protection";

type Body = Record<string, unknown>;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const HAS_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const DISALLOWED_URL_CHARS = /[\u0000-\u001f\u007f\s]/;

// Accepts only http: or https: URLs; optionally normalizes bare domains (e.g. "example.com") to https://
function parseHttpUrl(raw: string, options?: { allowBareDomain?: boolean; maxLength?: number }): string | null {
  if (!raw || DISALLOWED_URL_CHARS.test(raw)) return null;
  const allowBare = options?.allowBareDomain ?? false;
  const hasScheme = HAS_SCHEME.test(raw);
  if (!hasScheme && (!allowBare || raw.startsWith("/"))) return null;
  const candidate = hasScheme ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    if (!hasScheme && !parsed.hostname.includes(".")) return null;
    return options?.maxLength ? parsed.href.slice(0, options.maxLength) : parsed.href;
  } catch {
    return null;
  }
}

const tooMany = (retryAfter: number) =>
  Response.json({ error: "rate_limited", retryAfter }, { status: 429, headers: { "Retry-After": String(retryAfter) } });

// Receives the contact form and delivers it two ways: the Modusys CRM (signed webhook) and email (Resend).
export async function POST(req: Request) {
  // Looser limit on every request, before parsing JSON
  const ip = getClientIp(req);
  const requests = await checkRateLimit(`all:${ip}`, { maxRequests: REQUEST_LIMIT_MAX });
  if (!requests.allowed) return tooMany(requests.retryAfter);

  // Reject cross-site POST requests when Origin does not match the configured site origin
  if (!isAllowedOrigin(req)) {
    return Response.json({ error: "forbidden_origin" }, { status: 403 });
  }

  let b: Body;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return Response.json({ error: "Invalid request" }, { status: 400 });
    }
    b = parsed as Body;
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // Hidden field that real visitors never fill in: quietly accept and drop bot posts
  if (str(b.company, 100)) return Response.json({ ok: true });

  // Verify bot challenge token (Cloudflare Turnstile) when configured on the server
  const turnstileToken = str(b.turnstileToken, 4096) || str(b["cf-turnstile-response"], 4096);
  const botCheck = await verifyTurnstile(turnstileToken, ip);
  if (!botCheck.ok) {
    return Response.json({ error: botCheck.error }, { status: botCheck.status });
  }

  const name = str(b.name, 120), phone = str(b.phone, 30), email = str(b.email, 160), city = str(b.city, 120), state = str(b.state, 80);
  const type = str(b.type, 60), message = str(b.message, 3000), budgetKey = str(b.budget, 20);
  const budget = budgets.find((x) => x.v === budgetKey);
  // Vendors / suppliers fill a different second half of the form (company and what they supply, no budget)
  const vendor = b.kind === "vendor";
  const firm = str(b.firm, 160), supplies = str(b.supplies, 60), gst = str(b.gst, 20).toUpperCase();
  const rawWebsite = str(b.website, 300);
  const website = rawWebsite ? parseHttpUrl(rawWebsite, { allowBareDomain: true, maxLength: 300 }) : "";

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Please enter your name";
  if (!/^[+\d][\d\s()-]{8,}$/.test(phone)) errors.phone = "Please enter a valid phone number";
  // Email is optional, but must be valid when given
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "Please enter a valid email";
  // Only name and phone are required; state, city and budget are optional
  if (vendor) {
    if (firm.length < 2) errors.firm = "Please enter your company name";
    if (!supplyTypes.includes(supplies)) errors.supplies = "Please choose what you supply";
    if (gst && !/^[0-9A-Z]{15}$/.test(gst)) errors.gst = "GST number should be 15 letters and digits";
    if (rawWebsite && !website) errors.website = "Please enter a valid website URL";
  } else if (type && !enquiryTypes.includes(type)) errors.type = "Please choose from the list";
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 422 });

  // Strict limit on valid enquiries only, before anything is sent to the CRM or email
  const enquiries = await checkRateLimit(`valid:${ip}`);
  if (!enquiries.allowed) return tooMany(enquiries.retryAfter);

  const pageUrl =
    parseHttpUrl(str(b.pageUrl, 500), { maxLength: 500 }) ??
    parseHttpUrl(str(req.headers.get("referer"), 500), { maxLength: 500 }) ??
    "";
  const inquiry: Inquiry = vendor
    // Vendors reach Modusys through the same webhook fields, clearly labelled: type "Vendor – …", tier "Vendor",
    // and company / GST / website written at the top of the message
    ? { vendor, firm, name, phone, email, state, city, pageUrl, type: `Vendor – ${supplies}`, budget: { v: "", t: "Not applicable", tier: "Vendor" },
        message: [`Company: ${firm}`, `Supplies: ${supplies}`, `GST: ${gst || "Not given"}`, `Website: ${website || "Not given"}`, "", message || "(no message)"].join("\n") }
    : { vendor, firm: "", name, phone, email, state, city, type, message, pageUrl, budget: budget ?? { v: "", t: "Not given", tier: "Not given" } };

  // The two channels run side by side and never depend on each other.
  // The visitor sees success if either one delivered; an error only if both failed.
  const [crm, mail] = await Promise.all([sendToModusys(inquiry), sendEmail(inquiry)]);
  if (crm === "ok" || mail === "ok") return Response.json({ ok: true });
  if (crm === "off" && mail === "off") {
    console.warn("Contact form: no delivery channel configured, enquiry not delivered");
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  return Response.json({ error: "send_failed" }, { status: 502 });
}

type Inquiry = { vendor: boolean; firm: string; name: string; phone: string; email: string; state: string; city: string; type: string; message: string; budget: { v: string; t: string; tier: string }; pageUrl: string };
type Result = "ok" | "failed" | "off";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Signed webhook into the Modusys CRM (MODUSYS_WEBHOOK_URL + THEFURN_WEBHOOK_SECRET, server-only).
// Up to 3 attempts on network errors, 429 and 5xx, all with the same externalId so Modusys merges repeats.
// Logs status codes only: never the visitor's details or the secret.
async function sendToModusys(q: Inquiry): Promise<Result> {
  const url = process.env.MODUSYS_WEBHOOK_URL, secret = process.env.THEFURN_WEBHOOK_SECRET;
  if (!url || !secret) return "off";
  const opt = (v: string) => v || undefined;
  const body = JSON.stringify({
    externalId: randomUUID(),
    submittedAt: new Date().toISOString(),
    name: q.name, phone: q.phone,
    email: opt(q.email), state: opt(q.state), city: opt(q.city), inquiryType: opt(q.type),
    budgetLabel: q.budget.t, tier: q.budget.tier, message: opt(q.message), pageUrl: opt(q.pageUrl),
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(attempt * 600);
    // Fresh timestamp each attempt so a retry stays inside the 5-minute window
    const ts = String(Date.now());
    const sig = createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
    try {
      const res = await fetch(url, {
        method: "POST", body, signal: AbortSignal.timeout(8000),
        headers: { "Content-Type": "application/json", "X-TheFurn-Timestamp": ts, "X-TheFurn-Signature": sig },
      });
      if (res.status === 200 || res.status === 201) return "ok";
      console.error("Contact form: Modusys webhook returned", res.status);
      if (res.status !== 429 && res.status < 500) return "failed"; // 401 / 422: retrying won't help
    } catch (e) {
      console.error("Contact form: Modusys webhook network error", e instanceof Error ? e.name : "unknown");
    }
  }
  return "failed";
}

// Email copy through Resend when RESEND_API_KEY and CONTACT_TO_EMAIL are set
async function sendEmail(q: Inquiry): Promise<Result> {
  // Vendor enquiries can go to their own inbox (VENDOR_TO_EMAIL); otherwise the usual address
  const key = process.env.RESEND_API_KEY, to = (q.vendor && process.env.VENDOR_TO_EMAIL) || process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return "off";
  const text = q.vendor ? [
    "VENDOR / SUPPLIER ENQUIRY (not a customer)",
    `Name: ${q.name}`, `Phone: ${q.phone}`, `Email: ${q.email || "Not given"}`, `City: ${q.city}, ${q.state}`, "", q.message,
  ].join("\n") : [
    `Customer category: ${q.budget.tier} (${q.budget.t})`,
    `Name: ${q.name}`, `Phone: ${q.phone}`, `Email: ${q.email || "Not given"}`, `City: ${q.city}, ${q.state}`,
    `Looking for: ${q.type || "Not specified"}`, "", q.message || "(no message)",
  ].join("\n");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL ?? "The Furn <onboarding@resend.dev>",
        to: to.split(",").map((s) => s.trim()),
        ...(q.email && { reply_to: q.email }),
        subject: q.vendor ? `[VENDOR] ${q.firm} – ${q.type.replace("Vendor – ", "")}` : `[${q.budget.tier}] New enquiry from ${q.name}`,
        text,
      }),
    });
    if (res.ok) return "ok";
    console.error("Contact form: Resend error", res.status);
  } catch (e) {
    console.error("Contact form: Resend network error", e instanceof Error ? e.name : "unknown");
  }
  return "failed";
}
