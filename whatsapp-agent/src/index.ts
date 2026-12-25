// Web server for Meta's webhook (reached through the Cloudflare tunnel at wa.thefurn.co).
//   GET  /webhook  Meta's one-time verification (hub.challenge)
//   POST /webhook  incoming messages, checked against Meta's signature
//   GET  /health   container health check
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { config } from "./config.js";
import { migrate } from "./db.js";
import { handleInbound } from "./handler.js";
import { slackHello, startJobs } from "./jobs.js";
import { InboundDispatcher, MAX_CONCURRENT_INBOUND, MAX_PENDING_PER_PHONE } from "./limits.js";
import { ensureSubscribed, parseWebhook, validSignature, validVerifyToken, type Inbound } from "./meta.js";

// Meta documents WhatsApp webhook payloads of up to 3 MB. Don't go lower: Meta retries a rejected delivery
// for up to 7 days, but it would be refused every time and the customer's message lost.
export const WEBHOOK_MAX_BODY_BYTES = 3 * 1024 * 1024;

export function createApp(
  onInbound: (m: Inbound) => Promise<void> = handleInbound,
  options?: { maxGlobal?: number; maxPerPhone?: number },
): Hono {
  const app = new Hono();
  const dispatcher = new InboundDispatcher(
    onInbound,
    options?.maxGlobal ?? MAX_CONCURRENT_INBOUND,
    options?.maxPerPhone ?? MAX_PENDING_PER_PHONE,
  );

  app.get("/health", (c) => c.text("ok"));

  app.get("/webhook", (c) => {
    const mode = c.req.query("hub.mode");
    const token = c.req.query("hub.verify_token");
    const challenge = c.req.query("hub.challenge") ?? "";
    if (mode === "subscribe" && validVerifyToken(token)) return c.text(challenge);
    return c.text("forbidden", 403);
  });

  app.post(
    "/webhook",
    bodyLimit({
      maxSize: WEBHOOK_MAX_BODY_BYTES,
      onError: (c) => c.text("payload too large", 413),
    }),
    async (c) => {
      const sig = c.req.header("x-hub-signature-256");
      if (!sig?.startsWith("sha256=") || !/^[0-9a-f]{64}$/i.test(sig.slice(7)) || !config.meta.appSecret) {
        return c.text("bad signature", 401);
      }
      const raw = await c.req.text();
      if (!validSignature(raw, sig)) return c.text("bad signature", 401);
      let body: unknown;
      try { body = JSON.parse(raw); } catch { return c.text("bad json", 400); }
      // Reply to Meta at once; process in the background, serialized per phone with a global concurrency cap
      for (const m of parseWebhook(body)) {
        dispatcher.enqueue(m);
      }
      return c.text("ok");
    },
  );

  return app;
}

export const app = createApp();

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  await migrate();
  startJobs();
  void ensureSubscribed();
  void slackHello();
  serve({ fetch: app.fetch, port: config.port }, (info) => console.log(`The Furn WhatsApp agent on :${info.port} (CRM url ${config.crm.webhookUrl ? "set" : "missing"}, secret ${config.crm.webhookSecret ? "set" : "missing"})`));
}
