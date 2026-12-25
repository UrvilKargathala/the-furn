// Whole conversations through handleInbound, with WhatsApp, Claude, the CRM and Postgres all faked.
import { before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import type { Chat } from "./db.js";

const TEAM = "910000000000", CUSTOMER = "919876543210";
Object.assign(process.env, {
  ANTHROPIC_API_KEY: "test-key", META_ACCESS_TOKEN: "test", META_PHONE_NUMBER_ID: "1", OWNER_PHONE: TEAM,
  MODUSYS_WEBHOOK_URL: "https://crm.invalid/hook", THEFURN_WEBHOOK_SECRET: "test", KNOWLEDGE_URL: "https://site.invalid/llms-full.txt",
});

type Sent = { to: string; text: string };
const sent: Sent[] = [], bookings: unknown[][] = [], claude: { stop_reason: string; content: unknown[] }[] = [];
let chat: Chat, crmCalls = 0, n = 0;
let say: (m: { text?: string; replyId?: string }) => Promise<void>;
let visit: Record<string, string>;

const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200, headers: { "content-type": "application/json" } });
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  if (url.includes("graph.facebook.com")) {
    if (!body.status) sent.push({ to: body.to, text: body.text?.body ?? body.interactive?.body?.text ?? "" });
    return json({});
  }
  if (url.includes("crm.invalid")) { crmCalls++; return json({}); }
  if (url.includes("site.invalid")) return new Response("The Furn, Surat.");
  if (url.includes("/v1/messages")) return json({ id: "m", type: "message", role: "assistant", model: "test", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, ...claude.shift() });
  throw new Error(`unexpected request: ${url}`);
};

before(async () => {
  const { pool } = await import("./db.js");
  const { handleInbound } = await import("./handler.js");
  const { booking } = await import("./config.js");
  const { bookableDays } = await import("./slots.js");
  visit = { visitType: "site", service: booking.services[0].id, name: "Rupal", area: "Vesu", day: bookableDays()[0], slot: booking.slots[0].id };
  const query = async (sql: string, v: unknown[] = []) => {
    if (sql.includes("INTO handled")) return { rowCount: 1, rows: [] };
    if (sql.includes("INTO chats")) return { rows: [structuredClone(chat)] };
    if (sql.includes("INTO bookings")) { bookings.push(v); return { rows: [{ id: bookings.length }] }; }
    if (sql.includes("window_start >")) return { rows: [{ open: true }] };
    if (sql.startsWith("UPDATE chats")) {
      for (const [, k, i] of sql.matchAll(/(step|draft|history) = \$(\d+)/g)) {
        const val = v[Number(i) - 1] as string;
        Object.assign(chat, { [k]: k === "step" ? val : JSON.parse(val) });
      }
      return { rows: [] };
    }
    throw new Error(`unexpected query: ${sql}`);
  };
  (pool as unknown as { query: typeof query }).query = query;
  say = (m) => handleInbound({ id: `m${n++}`, from: CUSTOMER, name: "Rupal", ...m });
});

beforeEach(() => {
  sent.length = bookings.length = claude.length = crmCalls = 0;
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
  assert.match(toTeam()[1], /NEW BOOKING/);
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
