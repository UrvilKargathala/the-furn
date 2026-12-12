import { test } from "node:test";
import assert from "node:assert/strict";
import { step, parseNameArea } from "./menu.js";
import { bookableDays } from "./slots.js";

// Fixed "now": Wednesday 26 Nov 2026, 12:00 IST
const NOW = new Date("2026-11-26T06:30:00Z");

test("bookable days skip Sundays and start tomorrow", () => {
  const days = bookableDays(NOW);
  assert.equal(days[0], "2026-11-27");
  assert.ok(!days.includes("2026-11-29"), "Sunday excluded");
  assert.equal(days.length, 12); // 14 days minus 2 Sundays
});

test("full site-visit booking through the menu", () => {
  let r = step("idle", {}, { text: "Hi THE FURN, I'd like to book a site visit." }, NOW);
  assert.equal(r.step, "menu");
  r = step(r.step, r.draft, { replyId: "book_site" }, NOW);
  assert.equal(r.step, "service");
  r = step(r.step, r.draft, { replyId: "svc_kitchen" }, NOW);
  assert.equal(r.step, "details");
  r = step(r.step, r.draft, { text: "Rupal, Vesu" }, NOW);
  assert.equal(r.step, "day");
  assert.deepEqual([r.draft.name, r.draft.area], ["Rupal", "Vesu"]);
  r = step(r.step, r.draft, { replyId: "day_2026-11-28" }, NOW);
  assert.equal(r.step, "slot");
  r = step(r.step, r.draft, { replyId: "slot_s1" }, NOW);
  assert.equal(r.step, "confirm");
  r = step(r.step, r.draft, { replyId: "confirm_yes" }, NOW);
  assert.equal(r.step, "idle");
  assert.equal(r.replies[0].kind, "book");
});

test("Sunday or past days are refused", () => {
  const r = step("day", { visitType: "site", service: "kitchen", name: "A", area: "B" }, { replyId: "day_2026-11-29" }, NOW);
  assert.equal(r.step, "day");
});

test("typed question goes to the AI, then the menu continues", () => {
  const r = step("service", { visitType: "site" }, { text: "do you make pooja units?" }, NOW);
  assert.equal(r.replies[0].kind, "ai");
  assert.equal(r.replies[1].kind, "list");
  assert.equal(r.step, "service");
});

test("STOP opts out", () => {
  const r = step("menu", {}, { text: "STOP" }, NOW);
  assert.equal(r.optOut, true);
});

test("name and area parsing", () => {
  assert.deepEqual(parseNameArea("Trusha from Pal"), { name: "Trusha", area: "Pal" });
  assert.deepEqual(parseNameArea("Deepak Vesu"), { name: "Deepak", area: "Vesu" });
  assert.deepEqual(parseNameArea("Poonam"), { name: "Poonam", area: "" });
});

test("AI bookings are checked against real days and rules", async () => {
  process.env.ANTHROPIC_API_KEY ??= "";
  const { checkBooking, pickModel } = await import("./ai.js");
  const base = { visitType: "site" as const, service: "kitchen", name: "Rupal", area: "Vesu", day: "2026-11-28", slot: "s1" };
  assert.equal(checkBooking(base, NOW), null);
  assert.match(checkBooking({ ...base, day: "2026-11-29" }, NOW) ?? "", /not bookable/); // Sunday
  assert.match(checkBooking({ ...base, area: "" }, NOW) ?? "", /Area/);
  assert.equal(checkBooking({ ...base, visitType: "studio", area: "" }, NOW), null);
  assert.equal(pickModel("do you make wardrobes?", []), "claude-sonnet-5-5");
  assert.equal(pickModel("x".repeat(400), []), "claude-opus-5-5");
});

test("team alert template parameter is one clean line", async () => {
  const { oneLine } = await import("./meta.js");
  const out = oneLine("NEW BOOKING #3 - The Furn\nName: Urvil\n\nPlease confirm.");
  assert.equal(out, "NEW BOOKING #3 - The Furn · Name: Urvil · Please confirm.");
  assert.ok(!/\n|\s{2,}/.test(out));
  assert.ok(oneLine("x".repeat(5000)).length <= 1024);
});

test("calendar feed: Mondays and ICS events", async () => {
  const { pastMondays, buildIcs } = await import("./calendar.js");
  // Saturday 12 Dec 2026, 16:00 IST -> last Monday is 7 Dec
  assert.equal(pastMondays(new Date("2026-12-12T10:30:00Z"), 2).join(), "2026-12-07,2026-11-30");
  // Monday 14 Dec before 7 PM IST -> still 7 Dec; after 7 PM -> 14 Dec
  assert.equal(pastMondays(new Date("2026-12-14T12:00:00Z"), 1)[0], "2026-12-07");
  assert.equal(pastMondays(new Date("2026-12-14T14:00:00Z"), 1)[0], "2026-12-14");
  const ics = buildIcs([{ monday: "2026-12-07", chats: 5, bookings: 3, site: 2, upcoming: 4 }], new Date("2026-12-12T00:00:00Z"));
  assert.match(ics, /DTSTART:20261207T133000Z/);
  assert.match(ics, /SUMMARY:The Furn WhatsApp: 5 new chats\\, 3 visit requests/);
  assert.match(ics, /\(2 site\\, 1 studio\)/);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
});
