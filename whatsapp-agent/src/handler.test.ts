// Whole conversations through handleInbound, with WhatsApp, Claude, the CRM and Postgres all faked.
import { before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import type { Chat } from "./db.js";
import { MAX_MESSAGE_CHARS } from "./limits.js";

const TEAM = "910000000000", CUSTOMER = "919876543210";
Object.assign(process.env, {
  ANTHROPIC_API_KEY: "test-key", META_ACCESS_TOKEN: "test", META_PHONE_NUMBER_ID: "1", META_APP_SECRET: "test-secret", OWNER_PHONE: TEAM,
  MODUSYS_WEBHOOK_URL: "https://crm.invalid/hook", THEFURN_WEBHOOK_SECRET: "test", KNOWLEDGE_URL: "https://site.invalid/llms-full.txt",
});

type Sent = { to: string; text: string };
type AnthropicCall = { model: string; system: string; messages: Array<{ role: string; content: string }> };
const sent: Sent[] = [], bookings: unknown[][] = [], claude: { stop_reason: string; content: unknown[] }[] = [];
const anthropicCalls: AnthropicCall[] = [];
let failNextTo = "";
let anthropicInFlight = 0, maxAnthropicInFlight = 0, anthropicDelayMs = 0;
let chat: Chat, crmCalls = 0, n = 0;
let say: (m: { text?: string; replyId?: string }) => Promise<void>;
let visit: Record<string, string>;
let handleInboundFn: typeof import("./handler.js").handleInbound;
let aiRateLimiterRef: typeof import("./handler.js").aiRateLimiter;
let limitAlertsRef: typeof import("./handler.js").limitAlerts;
let rateLimitText: string;
let opusRateLimiterRef: typeof import("./ai.js").opusRateLimiter;
let createAppFn: typeof import("./index.js").createApp;

const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200, headers: { "content-type": "application/json" } });
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  if (url.includes("graph.facebook.com")) {
    if (!body.status && body.to === failNextTo) { failNextTo = ""; return new Response("temporary", { status: 500 }); }
    if (!body.status) sent.push({ to: body.to, text: body.text?.body ?? body.interactive?.body?.text ?? "" });
    return json({});
  }
  if (url.includes("crm.invalid")) { crmCalls++; return json({}); }
  if (url.includes("site.invalid")) return new Response("The Furn, Surat.");
  if (url.includes("/v1/messages")) {
    anthropicInFlight++;
    maxAnthropicInFlight = Math.max(maxAnthropicInFlight, anthropicInFlight);
    anthropicCalls.push({ model: body.model, system: JSON.stringify(body.system ?? ""), messages: body.messages ?? [] });
    if (anthropicDelayMs > 0) await new Promise((r) => setTimeout(r, anthropicDelayMs));
    anthropicInFlight--;
    const next = claude.shift() ?? { stop_reason: "end_turn", content: [{ type: "text", text: "We design modular furniture in Surat." }] };
    return json({ id: "m", type: "message", role: "assistant", model: body.model ?? "test", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, ...next });
  }
  throw new Error(`unexpected request: ${url}`);
};

before(async () => {
  const { pool } = await import("./db.js");
  const handlerMod = await import("./handler.js");
  const aiMod = await import("./ai.js");
  const indexMod = await import("./index.js");
  const { booking } = await import("./config.js");
  const { bookableDays } = await import("./slots.js");
  handleInboundFn = handlerMod.handleInbound;
  aiRateLimiterRef = handlerMod.aiRateLimiter;
  limitAlertsRef = handlerMod.limitAlerts;
  rateLimitText = handlerMod.RATE_LIMIT_TEXT;
  opusRateLimiterRef = aiMod.opusRateLimiter;
  createAppFn = indexMod.createApp;
  visit = { visitType: "site", service: booking.services[0].id, name: "Rupal", area: "Vesu", day: bookableDays()[0], slot: booking.slots[0].id };
  const query = async (sql: string, v: unknown[] = []) => {
    if (sql.includes("INTO handled")) return { rowCount: 1, rows: [] };
    if (sql.includes("INTO chats")) return { rows: [structuredClone(chat)] };
    if (sql.includes("INTO bookings")) { bookings.push(v); return { rows: [{ id: bookings.length }] }; }
    if (sql.includes("FROM bookings") && sql.includes("id = $1")) {
      const [phone, name, , service, area, day, slot, , budget, status] = bookings[Number(v[0]) - 1] as string[];
      return { rows: [{ id: v[0], phone, name, service, area, day, slot, budget, status, rep_name: "", asked_at: null, nudges: 0 }] };
    }
    if (sql.includes("FROM bookings")) return { rows: [] };
    if (sql.startsWith("UPDATE bookings")) return { rowCount: 1, rows: [] };
    if (sql.includes("window_start >")) return { rows: [{ open: true }] };
    if (sql.startsWith("UPDATE chats")) {
      for (const [, k, i] of sql.matchAll(/(step|draft|history|opted_out) = \$(\d+)/g)) {
        const val = v[Number(i) - 1];
        Object.assign(chat, { [k]: k === "step" || k === "opted_out" ? val : JSON.parse(String(val)) });
      }
      return { rows: [] };
    }
    throw new Error(`unexpected query: ${sql}`);
  };
  (pool as unknown as { query: typeof query }).query = query;
  say = (m) => handleInboundFn({ id: `m${n++}`, from: CUSTOMER, name: "Rupal", ...m });
});

beforeEach(() => {
  sent.length = bookings.length = claude.length = anthropicCalls.length = crmCalls = 0;
  failNextTo = "";
  anthropicInFlight = maxAnthropicInFlight = anthropicDelayMs = 0;
  aiRateLimiterRef.reset();
  limitAlertsRef?.reset();
  opusRateLimiterRef.reset();
  chat = { phone: CUSTOMER, name: "Rupal", step: "menu", draft: {}, history: [], paused_until: null, opted_out: false };
});

const claudeBooks = () => claude.push(
  { stop_reason: "tool_use", content: [{ type: "tool_use", id: "t", name: "book_visit", input: visit }] },
  { stop_reason: "end_turn", content: [{ type: "text", text: "Please confirm below." }] },
);
const toTeam = () => sent.filter((s) => s.to === TEAM).map((s) => s.text);

test("a visit taken by typed chat alerts the team at once, but is saved only after the customer confirms", async () => {
  claudeBooks();
  await say({ text: "Site visit for a kitchen, Rupal, Vesu, tomorrow morning" });
  assert.equal(bookings.length, 0);
  assert.equal(crmCalls, 0);
  assert.equal(chat.step, "confirm");
  assert.equal(toTeam().length, 1);
  assert.match(toTeam()[0], /NOT CONFIRMED YET/);
  assert.match(toTeam()[0], /Rupal/);
  assert.ok(toTeam()[0].includes(CUSTOMER));

  await say({ text: "yes" });
  assert.equal(bookings.length, 1);
  assert.equal(crmCalls, 1);
  assert.equal(chat.step, "idle");
  assert.match(toTeam()[1], /NEW SITE VISIT REQUEST/);
});

test("repeating the same unconfirmed visit does not alert the team twice, a changed one does", async () => {
  claudeBooks();
  await say({ text: "Site visit please" });
  claudeBooks();
  await say({ text: "so is it done now?" });
  assert.equal(toTeam().length, 1);
  visit = { ...visit, area: "Adajan" };
  claudeBooks();
  await say({ text: "Sorry, the area is Adajan" });
  assert.equal(toTeam().length, 2);
  assert.match(toTeam()[1], /Adajan/);
  assert.equal(bookings.length, 0);
});

test("10 rapid 301-char messages from one phone process serially, enforce rate limit, and cap Opus calls", async () => {
  anthropicDelayMs = 15;
  let processed = 0;
  let resolveAll!: () => void;
  const allDone = new Promise<void>((r) => { resolveAll = r; });

  const testApp = createAppFn(async (m) => {
    await handleInboundFn(m);
    processed++;
    if (processed === 10) resolveAll();
  });

  const inertText = "x".repeat(301);
  const sends: Array<Response | Promise<Response>> = [];
  for (let i = 1; i <= 10; i++) {
    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [{ changes: [{ value: {
        contacts: [{ wa_id: CUSTOMER, profile: { name: "TestUser" } }],
        messages: [{ id: `wamid.inert.test.${i}`, from: CUSTOMER, type: "text", text: { body: inertText } }],
      } }] }],
    });
    const sig = "sha256=" + createHmac("sha256", "test-secret").update(payload).digest("hex");
    sends.push(testApp.request("/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "x-hub-signature-256": sig },
      body: payload,
    }));
  }

  const responses = await Promise.all(sends);
  for (const r of responses) assert.equal(r.status, 200);
  await allDone;

  assert.equal(maxAnthropicInFlight, 1, "per-phone messages must not invoke Claude concurrently");
  assert.equal(anthropicCalls.length, 8, "per-phone AI rate limiter must cap burst calls below 10");

  const opusCalls = anthropicCalls.filter((c) => c.model === "claude-opus-5-5").length;
  assert.equal(opusCalls, 2, "per-phone daily Opus quota must cap Opus calls");

  const rateLimitedReplies = sent.filter((s) => s.to === CUSTOMER && s.text === rateLimitText);
  assert.equal(rateLimitedReplies.length, 2, "each rate-limited message should get the static handover text");
  assert.match(rateLimitText, /wa\.me\/919925618895/);
});

test("oversized inbound text is truncated before storing in history and sending to Claude", async () => {
  const huge = "q".repeat(MAX_MESSAGE_CHARS + 500);
  await say({ text: huge });

  assert.equal(anthropicCalls.length, 1);
  const storedUserTurn = chat.history.find((t) => t.role === "user");
  assert.ok(storedUserTurn);
  assert.equal(storedUserTurn.content.length, MAX_MESSAGE_CHARS);

  const sentToClaude = anthropicCalls[0].messages[anthropicCalls[0].messages.length - 1].content;
  assert.ok(sentToClaude.endsWith("q".repeat(MAX_MESSAGE_CHARS)));
  assert.ok(!sentToClaude.includes("q".repeat(MAX_MESSAGE_CHARS + 1)));
});

test("STOP opt-out and interactive button/list taps bypass the AI rate limiter", async () => {
  // Exhaust the per-phone AI rate limit (8 calls a minute)
  for (let i = 0; i < 8; i++) {
    await say({ text: `Question ${i}` });
  }
  assert.equal(anthropicCalls.length, 8);

  // The 9th AI question is rate-limited; the menu still follows, so a visit can be booked
  await say({ text: "Question 9" });
  assert.equal(anthropicCalls.length, 8);
  const toCustomer = sent.filter((s) => s.to === CUSTOMER);
  assert.equal(toCustomer.at(-2)?.text, rateLimitText);
  assert.equal(toCustomer.at(-1)?.text, "How can we help?");

  // Interactive button tap still works
  await say({ replyId: "book_site" });
  assert.equal(chat.step, "service");

  // Interactive list tap still works
  await say({ replyId: "svc_kitchen" });
  assert.equal(chat.step, "budget");

  // STOP opt-out still works
  await say({ text: "STOP" });
  assert.equal(chat.opted_out, true);
  assert.equal(chat.step, "idle");
});

test("a customer typing one question every 2 minutes is not blocked", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  for (let i = 0; i < 25; i++) {
    await say({ text: `Question ${i}` });
    t.mock.timers.tick(120_000);
  }
  assert.equal(anthropicCalls.length, 25);
});

test("the team hears about a rate-limited customer once an hour, with their message", async () => {
  for (let i = 0; i < 8; i++) await say({ text: `Question ${i}` });
  assert.equal(toTeam().length, 0);
  await say({ text: "I want to book a visit in Vesu" });
  await say({ text: "Anyone there?" });
  assert.equal(toTeam().length, 1);
  assert.match(toTeam()[0], /I want to book a visit in Vesu/);
  assert.ok(toTeam()[0].includes(CUSTOMER));
});

test("confirming again after the thank-you failed to send does not book twice", async () => {
  chat = { ...chat, step: "confirm", draft: { ...visit, budget: "5-10" } as Chat["draft"] };
  failNextTo = CUSTOMER;
  await assert.rejects(say({ replyId: "confirm_yes" }), /WhatsApp send failed 500/);
  await say({ replyId: "confirm_yes" });
  assert.equal(bookings.length, 1);
  assert.equal(crmCalls, 1);
  assert.equal(toTeam().length, 1);
  assert.match(sent.filter((s) => s.to === CUSTOMER).at(-1)!.text, /already have your visit request/);
});

test("a customer who sent STOP gets reminders again once they book a new visit", async () => {
  await say({ text: "STOP" });
  assert.equal(chat.opted_out, true);
  await say({ text: "hi" });
  assert.equal(chat.opted_out, true, "only a new booking turns reminders back on");
  chat = { ...chat, step: "confirm", draft: { ...visit, budget: "5-10" } as Chat["draft"] };
  await say({ replyId: "confirm_yes" });
  assert.equal(bookings.length, 1);
  assert.equal(chat.opted_out, false);
});

test("Claude is told the website's order: studio visit and design, fixed quote, advance, then site visit", async () => {
  await say({ text: "How do quotes work?" });
  const { system } = anthropicCalls[0];
  assert.doesNotMatch(system, /quoted after a site visit/);
  assert.match(system, /studio visit[^.]*itemised, fixed quote[^.]*advance[^.]*site visit/);
});
