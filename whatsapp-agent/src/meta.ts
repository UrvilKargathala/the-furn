// WhatsApp Cloud API: verify webhook signatures and send messages (text, buttons, lists).
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config.js";

/** Meta signs every webhook body with the app secret (X-Hub-Signature-256: sha256=<hex>) */
export function validSignature(rawBody: string, header: string | undefined): boolean {
  if (!header?.startsWith("sha256=") || !config.meta.appSecret) return false;
  const got = header.slice(7);
  if (!/^[0-9a-f]{64}$/i.test(got)) return false;
  const gotBuf = Buffer.from(got, "hex");
  const expectedBuf = createHmac("sha256", config.meta.appSecret).update(rawBody).digest();
  return gotBuf.length === expectedBuf.length && timingSafeEqual(gotBuf, expectedBuf);
}

/** Constant-time check for Meta's one-time GET /webhook hub.verify_token */
export function validVerifyToken(token: string | undefined): boolean {
  if (!token || !config.meta.verifyToken) return false;
  const gotBuf = createHash("sha256").update(token, "utf8").digest();
  const expectedBuf = createHash("sha256").update(config.meta.verifyToken, "utf8").digest();
  return timingSafeEqual(gotBuf, expectedBuf);
}

export type Button = { id: string; title: string };
type Row = { id: string; title: string; description?: string };

async function send(to: string, payload: Record<string, unknown>): Promise<void> {
  const url = `https://graph.facebook.com/${config.meta.graphVersion}/${config.meta.phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: "POST", signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${config.meta.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...payload }),
  });
  if (!res.ok) throw new Error(`WhatsApp send failed ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

export const sendText = (to: string, body: string) => send(to, { type: "text", text: { body, preview_url: false } });

/**
 * An approved Meta template (needed outside the 24-hour window). Body parameters fill {{1}}, {{2}}, ... in order;
 * buttonIds are what a tap on each of the template's quick-reply buttons sends back, in order.
 */
export const sendTemplate = (to: string, name: string, params: string[], buttonIds: string[] = [], lang = "en") =>
  send(to, {
    type: "template",
    template: {
      name, language: { code: lang },
      components: [
        ...(params.length ? [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] : []),
        ...buttonIds.map((payload, i) => ({ type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload }] })),
      ],
    },
  });

/** Template parameters: no line breaks, tabs or 4+ spaces, and at most 1024 characters */
export const oneLine = (s: string) => s.replace(/\s*\n+\s*/g, " · ").replace(/\s{2,}/g, " ").trim().slice(0, 1000);

/** Up to 3 reply buttons (titles max 20 characters) */
export const sendButtons = (to: string, body: string, buttons: Button[]) =>
  send(to, {
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: body },
      action: { buttons: buttons.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: b.title.slice(0, 20) } })) },
    },
  });

/** A list behind one button (up to 10 rows; titles max 24 characters) */
export const sendList = (to: string, body: string, button: string, rows: Row[]) =>
  send(to, {
    type: "interactive",
    interactive: {
      type: "list",
      body: { text: body },
      action: { button: button.slice(0, 20), sections: [{ title: "Options", rows: rows.slice(0, 10).map((r) => ({ id: r.id, title: r.title.slice(0, 24), description: r.description?.slice(0, 72) })) }] },
    },
  });

/** Blue ticks on the customer's message */
export async function markRead(messageId: string): Promise<void> {
  const url = `https://graph.facebook.com/${config.meta.graphVersion}/${config.meta.phoneNumberId}/messages`;
  await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.meta.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: messageId }),
  }).catch(() => {});
}

/** Inbound message, normalised from Meta's webhook payload */
// Meta only forwards a WhatsApp account's messages to apps that account is subscribed to.
// Subscribing again is harmless, so do it on every start and log the outcome.
export async function ensureSubscribed(): Promise<void> {
  const { wabaId, accessToken, graphVersion } = config.meta;
  if (!wabaId || !accessToken) return;
  try {
    const res = await fetch(`https://graph.facebook.com/${graphVersion}/${wabaId}/subscribed_apps`, {
      method: "POST", headers: { Authorization: `Bearer ${accessToken}` },
    });
    console.log("WhatsApp account subscription:", res.status, (await res.text()).slice(0, 200));
  } catch (e) {
    console.error("WhatsApp account subscription failed", (e as Error).message);
  }
}

export const MAX_PROFILE_NAME_LENGTH = 64;

/** Strip ASCII/Unicode control and bidi override characters, collapse whitespace, trim, and bound length. */
export function sanitizeProfileName(name: unknown): string {
  if (typeof name !== "string") return "";
  const cleaned = name
    .replace(/[\r\n\t\v\f\u0085\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, MAX_PROFILE_NAME_LENGTH).join("").trim();
}

export type Inbound = { id: string; from: string; name: string; text?: string; replyId?: string; media?: boolean };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseWebhook(body: any): Inbound[] {
  const out: Inbound[] = [];
  for (const entry of body?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const v = change?.value;
      const names: Record<string, string> = {};
      for (const c of v?.contacts ?? []) names[c.wa_id] = sanitizeProfileName(c?.profile?.name);
      for (const m of v?.messages ?? []) {
        if (m.type === "reaction") continue; // an emoji on one of our messages needs no answer
        const msg: Inbound = { id: m.id, from: m.from, name: names[m.from] ?? "" };
        if (m.type === "text") msg.text = m.text?.body ?? "";
        else if (m.type === "interactive") msg.replyId = m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id;
        // A tap on a template button: ours carry the same ids as normal buttons
        else if (m.type === "button" && /^(visit_(yes|no)_\d+|rebook_\d+|talk_team)$/.test(m.button?.payload ?? "")) msg.replyId = m.button.payload;
        else if (m.type === "button") msg.text = m.button?.text ?? "";
        else msg.media = true;
        out.push(msg);
      }
    }
  }
  return out;
}
