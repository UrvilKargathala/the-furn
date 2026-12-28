// Site visit requests from booking to confirmation, with WhatsApp, the CRM and Postgres faked.
import { before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";

const TEAM = "910000000000", CUSTOMER = "919876543210", STRANGER = "919811111111";
Object.assign(process.env, {
  ANTHROPIC_API_KEY: "", META_ACCESS_TOKEN: "test", META_PHONE_NUMBER_ID: "1", META_APP_SECRET: "test-secret", OWNER_PHONE: TEAM,
  MODUSYS_WEBHOOK_URL: "https://crm.invalid/hook", THEFURN_WEBHOOK_SECRET: "test",
});

type Sent = { to: string; text: string; buttons: string[]; template?: string; params: string[] };
type Row = Record<string, unknown> & { id: number; phone: string; status: string; day: string; slot: string; asked_at: Date | null; nudges: number };
const sent: Sent[] = [], order: string[] = [];
let chats: Record<string, Record<string, unknown>> = {}, rows: Row[] = [];
let closed = new Set<string>(), rejectTemplates = new Set<string>(), failTo = new Set<string>();
let crmCalls = 0, crmWait: Promise<void> | undefined, n = 0;
let mod: typeof import("./visits.js"), handler: typeof import("./handler.js"), slots: typeof import("./slots.js");

const ok = () => new Response("{}", { status: 200 });
globalThis.fetch = async (input, init) => {
  const url = String(input), b = init?.body ? JSON.parse(String(init.body)) : {};
  if (url.includes("crm.invalid")) { crmCalls++; await crmWait; order.push("crm"); return ok(); }
  if (b.status) return ok();
  if (failTo.has(b.to) || rejectTemplates.has(b.template?.name)) return new Response("no", { status: 400 });
  const parts = b.template?.components ?? [];
  sent.push({
    to: b.to, text: b.text?.body ?? b.interactive?.body?.text ?? "", template: b.template?.name,
    params: parts.find((p: { type: string }) => p.type === "body")?.parameters.map((p: { text: string }) => p.text) ?? [],
    buttons: b.interactive?.action?.buttons?.map((x: { reply: { id: string } }) => x.reply.id)
      ?? parts.filter((p: { type: string }) => p.type === "button").map((p: { parameters: { payload: string }[] }) => p.parameters[0].payload),
  });
  order.push(b.to === TEAM ? "team" : "customer");
  return ok();
};

before(async () => {
  const { pool } = await import("./db.js");
  mod = await import("./visits.js"); handler = await import("./handler.js"); slots = await import("./slots.js");
  const query = async (sql: string, v: unknown[] = []) => {
    const hit = (r: Row | undefined, set: Partial<Row>) => { if (!r) return { rowCount: 0, rows: [] }; Object.assign(r, set); return { rowCount: 1, rows: [{ ...r }] }; };
    if (sql.includes("INTO handled")) return { rowCount: 1, rows: [] };
    if (sql.includes("INTO chats")) {
      const p = v[0] as string;
      chats[p] ??= { phone: p, name: v[1], step: "idle", draft: {}, history: [], paused_until: null, opted_out: false };
      closed.delete(p);
      return { rows: [structuredClone(chats[p])] };
    }
    if (sql.startsWith("UPDATE chats")) {
      for (const [, k, i] of sql.matchAll(/(step|draft|history) = \$(\d+)/g)) chats[v[0] as string][k] = k === "step" ? v[Number(i) - 1] : JSON.parse(String(v[Number(i) - 1]));
      return { rows: [] };
    }
    if (sql.includes("window_start >")) return { rows: [{ open: !!chats[v[0] as string] && !closed.has(v[0] as string) }] };
    if (sql.includes("INTO bookings")) {
      const [phone, name, visit_type, service, area, day, slot, , budget, status] = v as string[];
      rows.push({ id: rows.length + 1, phone, name, visit_type, service, area, day, slot, budget, status, rep_name: "", asked_at: null, nudges: 0 });
      return { rows: [{ id: rows.length }] };
    }
    if (sql.startsWith("UPDATE bookings")) {
      const r = rows.find((x) => x.id === Number(v[0]));
      if (sql.includes("'confirmed'")) return hit(r?.status === "pending" ? r : undefined, { status: "confirmed", rep_name: v[1] });
      if (sql.includes("SET status = 'declined'")) return hit(r?.status === "pending" ? r : undefined, { status: "declined" });
      if (sql.includes("status = 'pending'")) return hit(r?.status === "declined" && r.phone === v[1] ? r : undefined, { name: v[2], service: v[3], budget: v[4], area: v[5], day: v[6] as string, slot: v[7] as string, status: "pending", asked_at: null, nudges: 0 });
      if (sql.includes("asked_at = now()")) return hit(r, { asked_at: new Date(), nudges: (r?.nudges ?? 0) + Number(v[1]) });
    }
    if (sql.includes("FROM bookings")) {
      if (sql.includes("id = $1")) return { rows: rows.filter((r) => r.id === Number(v[0]) && r.visit_type === "site").map((r) => ({ ...r })) };
      if (sql.includes("status = 'confirmed'")) return { rows: rows.filter((r) => r.status === "confirmed" && r.day === v[0] && r.slot === v[1]) };
      if (sql.includes("status = 'pending'")) return { rows: rows.filter((r) => r.status === "pending" && r.day >= (v[0] as string)).map((r) => ({ ...r })) };
    }
    throw new Error(`unexpected query: ${sql}`);
  };
  (pool as unknown as { query: typeof query }).query = query;
});

beforeEach(() => {
  sent.length = order.length = 0; rows = []; chats = {}; crmCalls = 0; crmWait = undefined;
  closed = new Set(); rejectTemplates = new Set(); failTo = new Set();
  chats[TEAM] = { phone: TEAM, name: "", step: "idle", draft: {}, history: [], paused_until: null, opted_out: false };
});

const from = (phone: string) => (m: { text?: string; replyId?: string }) => handler.handleInbound({ id: `v${n++}`, from: phone, name: "Rupal", ...m });
const to = (phone: string) => sent.filter((s) => s.to === phone);
const last = (phone: string) => to(phone).at(-1)!;
async function book(phone = CUSTOMER, day = slots.bookableDays()[2], kind = "book_site") {
  const c = from(phone);
  for (const m of [{ text: "hi" }, { replyId: kind }, { replyId: "svc_kitchen" }, { replyId: "bud_5-10" }, { text: kind === "book_site" ? "Rupal, Vesu" : "Rupal" }, { replyId: `day_${day}` }, { replyId: "slot_s3" }, { replyId: "confirm_yes" }]) await c(m);
}

test("a site visit is only requested until the team answers", async () => {
  await book();
  assert.equal(rows[0].status, "pending");
  assert.match(last(CUSTOMER).text, /received/i);
  assert.match(last(CUSTOMER).text, /not confirmed yet/i);
  assert.equal(to(TEAM).length, 1);
  assert.deepEqual(last(TEAM).buttons, ["visit_yes_1", "visit_no_1"]);
  for (const s of ["#1", "Rupal", "Vesu", `+${CUSTOMER}`, "Modular kitchen", "5 PM – 7 PM"]) assert.ok(last(TEAM).text.includes(s), s);
  assert.equal(crmCalls, 1);
});

test("Available, then a name: the customer hears who is coming", async () => {
  await book();
  await from(TEAM)({ replyId: "visit_yes_1" });
  assert.match(last(TEAM).text, /^Not confirmed yet\. Send a name to confirm\./);
  assert.match(last(TEAM).text, /Who will visit/);
  assert.equal(rows[0].status, "pending", "not confirmed until the name step is done");
  assert.match(last(CUSTOMER).text, /not confirmed yet/i);
  await from(TEAM)({ text: "Asha" });
  assert.deepEqual([rows[0].status, rows[0].rep_name], ["confirmed", "Asha"]);
  for (const s of ["confirmed", "Asha", slots.prettyDay(rows[0].day), "5 PM – 7 PM"]) assert.ok(last(CUSTOMER).text.includes(s), s);
  assert.equal(chats[TEAM].step, "idle");
});

test("Send without name confirms too", async () => {
  await book();
  await from(TEAM)({ replyId: "visit_yes_1" });
  await from(TEAM)({ replyId: "visit_noname_1" });
  assert.equal(rows[0].status, "confirmed");
  assert.match(last(CUSTOMER).text, /Our team will visit/);
});

test("words that are not a name are never sent to the customer as one", async () => {
  await book();
  await from(TEAM)({ replyId: "visit_yes_1" });
  const before = to(CUSTOMER).length;
  for (const text of ["yes", "ok", "Asha will go", "available", "not available", "9925618895", "I will check and tell you later in the evening, please wait"]) await from(TEAM)({ text });
  assert.equal(rows[0].status, "pending");
  assert.match(last(TEAM).text, /^That doesn't look like a name\. Not confirmed yet\./);
  assert.equal(to(CUSTOMER).length, before);
  await from(TEAM)({ text: "આશા" });
  assert.equal(rows[0].status, "confirmed");
});

test("Not available: the customer picks another time on the same booking", async () => {
  await book();
  await from(TEAM)({ replyId: "visit_no_1" });
  assert.equal(rows[0].status, "declined");
  assert.deepEqual(last(CUSTOMER).buttons, ["rebook_1", "talk_team"]);
  await from(CUSTOMER)({ replyId: "rebook_1" });
  const day = slots.bookableDays()[4];
  for (const replyId of [`day_${day}`, "slot_s1", "confirm_yes"]) await from(CUSTOMER)({ replyId });
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].status, rows[0].day, rows[0].slot, rows[0].name], ["pending", day, "s1", "Rupal"]);
  assert.deepEqual(last(TEAM).buttons, ["visit_yes_1", "visit_no_1"]);
  assert.equal(crmCalls, 1, "the CRM already has this customer");
});

test("a request is answered once", async () => {
  await book();
  await from(TEAM)({ replyId: "visit_yes_1" }); await from(TEAM)({ text: "Asha" });
  const before = to(CUSTOMER).length;
  await from(TEAM)({ replyId: "visit_no_1" }); await from(TEAM)({ replyId: "visit_yes_1" }); await from(TEAM)({ replyId: "visit_noname_1" });
  assert.deepEqual([rows[0].status, rows[0].rep_name], ["confirmed", "Asha"]);
  assert.equal(to(CUSTOMER).length, before);
  assert.match(last(TEAM).text, /already confirmed/i);
});

test("only the team can answer, and only the customer can pick a new time", async () => {
  await book();
  await from(STRANGER)({ replyId: "visit_yes_1" }); await from(CUSTOMER)({ replyId: "visit_noname_1" }); await from(STRANGER)({ text: "visits" });
  assert.equal(rows[0].status, "pending");
  assert.ok(!to(STRANGER).some((s) => s.text.includes("Vesu")));
  await from(TEAM)({ replyId: "visit_no_1" });
  await from(STRANGER)({ replyId: "rebook_1" });
  assert.notEqual(chats[STRANGER].step, "day");
});

test("the request shows who is already confirmed for that time", async () => {
  await book(); await from(TEAM)({ replyId: "visit_yes_1" }); await from(TEAM)({ text: "Asha" });
  await book(STRANGER);
  assert.match(last(TEAM).text, /Already confirmed for this time: Rupal, Vesu \(Asha\)/);
});

test("the customer's reply does not wait for the CRM, and comes before the team alert", async () => {
  let release!: () => void; crmWait = new Promise((r) => { release = r; });
  const done = book();
  while (!crmCalls) await new Promise((r) => setTimeout(r, 1));
  assert.match(last(CUSTOMER).text, /received/i);
  assert.equal(order.at(-1), "team"); assert.equal(order.at(-2), "customer");
  release(); await done;
});

test("outside the 24-hour window templates are used, with working buttons", async () => {
  closed.add(TEAM);
  await book();
  assert.equal(last(TEAM).template, "site_visit_request");
  assert.deepEqual(last(TEAM).buttons, ["visit_yes_1", "visit_no_1"]);
  assert.ok(last(TEAM).params.every((p) => !p.includes("\n")));
  await from(TEAM)({ replyId: "visit_yes_1" });
  closed.add(CUSTOMER);
  await from(TEAM)({ text: "Asha" });
  assert.equal(last(CUSTOMER).template, "site_visit_confirmed");
  assert.equal(last(CUSTOMER).params.length, 3);
});

test("until the new template is approved, the team is told to reply VISITS", async () => {
  closed.add(TEAM); rejectTemplates.add("site_visit_request");
  await book();
  assert.equal(last(TEAM).template, "team_alert");
  assert.match(last(TEAM).params[0], /VISITS/);
  await from(TEAM)({ text: "Visits" });
  assert.deepEqual(last(TEAM).buttons, ["visit_yes_1", "visit_no_1"]);
});

test("VISITS with nothing waiting says so", async () => {
  await from(TEAM)({ text: "visits" });
  assert.match(last(TEAM).text, /No site visit requests/i);
});

test("if the customer can't be reached, the team is told", async () => {
  await book(); await from(TEAM)({ replyId: "visit_yes_1" });
  failTo.add(CUSTOMER);
  await from(TEAM)({ text: "Asha" });
  assert.equal(rows[0].status, "confirmed");
  assert.match(last(TEAM).text, /could not be sent/i);
  assert.ok(last(TEAM).text.includes(`+${CUSTOMER}`));
});

test("a visit whose time has started can't be confirmed", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-28T05:00:00Z") });
  await book(CUSTOMER, "2026-12-29");
  t.mock.timers.setTime(+new Date("2026-12-29T12:00:00Z")); // 5:30 PM, slot began at 5 PM
  await from(TEAM)({ replyId: "visit_yes_1" });
  assert.equal(rows[0].status, "pending");
  assert.match(last(TEAM).text, /already started/i);
});

test("the team is reminded every 2 hours in working hours, 3 times unless the visit is near", async (t) => {
  const at = (iso: string) => { t.mock.timers.setTime(+new Date(iso)); return mod.remindTeam(); };
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-28T05:00:00Z") }); // Mon 10:30 AM
  await book(CUSTOMER, "2027-01-04"); // next Monday
  assert.equal(await at("2026-12-28T06:00:00Z"), 0, "too soon");
  assert.equal(await at("2026-12-28T07:01:00Z"), 1);
  assert.match(last(TEAM).text, /REMINDER/);
  assert.equal(await at("2026-12-28T09:02:00Z"), 1);
  assert.equal(await at("2026-12-28T15:00:00Z"), 0, "8:30 PM");
  assert.equal(await at("2026-12-29T05:00:00Z"), 1);
  assert.equal(await at("2026-12-29T09:00:00Z"), 0, "3 reminders are enough for now");
  assert.equal(await at("2027-01-02T05:00:00Z"), 1, "Saturday before a Monday visit");
  assert.equal(await at("2027-01-03T06:00:00Z"), 0, "Sunday");
  assert.equal(await at("2027-01-05T06:00:00Z"), 0, "the visit day has passed");
  assert.ok(!to(CUSTOMER).some((s) => /is confirmed/.test(s.text)));
});

test("studio visits work as before", async () => {
  await book(CUSTOMER, undefined, "book_studio");
  assert.equal(rows[0].status, "requested");
  assert.match(last(TEAM).text, /NEW BOOKING #1/);
  assert.deepEqual(last(TEAM).buttons, []);
  assert.match(last(CUSTOMER).text, /Our team will confirm on WhatsApp from \+91 99256 18895 shortly/);
});
