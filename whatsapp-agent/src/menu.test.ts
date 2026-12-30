import { test } from "node:test";
import assert from "node:assert/strict";
import { booking } from "./config.js";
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
  assert.equal(r.step, "budget");
  r = step(r.step, r.draft, { replyId: "bud_5-10" }, NOW);
  assert.equal(r.step, "details");
  assert.equal(r.draft.budget, "5-10");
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


test("unknown budget ids are asked again", () => {
  const r = step("budget", { visitType: "site", service: "kitchen" }, { replyId: "bud_xyz" }, NOW);
  assert.equal(r.step, "budget");
});

test("typing yes at the confirm step books the visit, like tapping Confirm", () => {
  const draft = { visitType: "site" as const, service: booking.services[0].id, name: "Rupal", area: "Vesu", day: bookableDays()[0], slot: booking.slots[0].id };
  for (const text of ["yes", "Yes please", "YES!", "ok", "Okay.", "confirm", "haan", "haan ji", "ha", "हाँ", "हां जी", "ठीक है", "હા", "હા જી", "👍"]) {
    const r = step("confirm", draft, { text });
    assert.deepEqual(r.replies[0], { kind: "book", draft }, `"${text}" should confirm`);
    assert.equal(r.step, "idle");
  }
  for (const text of ["yes but Monday instead", "no", "ok what about the price?", "not ok", "haan lekin kal nahi", "change"]) {
    const r = step("confirm", draft, { text });
    assert.equal(r.replies[0].kind, "ai", `"${text}" should not confirm`);
    assert.equal(r.step, "confirm");
  }
  // Outside the confirm step a plain "yes" books nothing
  assert.ok(!step("menu", {}, { text: "yes" }).replies.some((x) => x.kind === "book"));
});

test("a greeting before the name keeps the booking and is not part of the name", () => {
  const draft = { visitType: "site" as const, service: "kitchen", budget: "5-10" };
  const cases: [string, string, string][] = [
    ["Hello Shah, Vesu", "Shah", "Vesu"], ["Namaste, Rupal, Vesu", "Rupal", "Vesu"], ["hi rupal vesu", "rupal", "vesu"],
    ["Hi 👋🏽 Rupal, Vesu", "Rupal", "Vesu"], ["Hii!! Rupal from Vesu", "Rupal", "Vesu"], ["Hi, I am Rupal, Vesu", "Rupal", "Vesu"],
    ["Hello, my name is Rupal, Vesu", "Rupal", "Vesu"], ["Jai Shree Krishna, Rupal, Vesu", "Rupal", "Vesu"], ["Hello\nRupal\nVesu", "Rupal", "Vesu"],
    ["Hi રૂપલ, વેસુ", "રૂપલ", "વેસુ"], ["Rupal, Vesu", "Rupal", "Vesu"], ["Hiren, Vesu", "Hiren", "Vesu"], ["Hima Shah, Pal", "Hima Shah", "Pal"],
  ];
  for (const [text, name, area] of cases) {
    const r = step("details", draft, { text });
    assert.deepEqual([r.step, r.draft.name, r.draft.area, r.draft.service], ["day", name, area, "kitchen"], text);
  }
  const noArea = step("details", draft, { text: "Hi Rupal" });
  assert.deepEqual([noArea.step, noArea.draft.name], ["details_area", "Rupal"]);
  const area = step("details_area", { ...draft, name: "Rupal" }, { text: "Hi, Vesu" });
  assert.deepEqual([area.step, area.draft.name, area.draft.area], ["day", "Rupal", "Vesu"]);
  assert.equal(step("details", { ...draft, visitType: "studio" }, { text: "Hello Rupal Shah" }).draft.name, "Rupal Shah");
});

const MID_BOOKING = { visitType: "site" as const, service: "kitchen", budget: "5-10", name: "Rupal", area: "Vesu", day: "2026-11-28", slot: "s1" };
const BOOKING_STEPS = ["service", "budget", "details", "details_area", "day", "slot", "confirm"];

test("a menu word starts over, at every step", () => {
  for (const current of BOOKING_STEPS) {
    for (const text of ["menu", "start again", "book site visit", "hi menu"]) {
      const r = step(current, MID_BOOKING, { text }, NOW);
      assert.deepEqual([r.step, r.draft], ["menu", {}], `${current}: ${text}`);
    }
  }
});

test("a greeting on its own keeps a half-finished booking and asks the same question again", () => {
  for (const current of BOOKING_STEPS) {
    const question = step(current, MID_BOOKING, { replyId: "old_button" }, NOW).replies[0];
    for (const text of ["hi", "Hello!", "Hi 👋", "hey there", "Hello sir", "Hi good morning", "Hi The Furn", "jai shree krishna"]) {
      const r = step(current, MID_BOOKING, { text }, NOW);
      assert.deepEqual([r.step, r.draft], [current, MID_BOOKING], `${current}: ${text}`);
      assert.deepEqual(r.replies.at(-1), question, `${current}: ${text}`);
      assert.match((r.replies[0] as { body: string }).body, /MENU/);
    }
  }
  for (const current of ["idle", "menu"]) assert.deepEqual(step(current, {}, { text: "hi" }).step, "menu");
});

test("a short question after a greeting is answered, and a booking carries on", () => {
  for (const current of ["idle", ...BOOKING_STEPS]) {
    for (const text of ["Hi, kitchen price?", "hello price?", "hi what price", "hi need help"]) {
      const r = step(current, MID_BOOKING, { text }, NOW);
      assert.deepEqual(r.replies[0], { kind: "ai", question: text }, `${current}: ${text}`);
      assert.deepEqual([r.step, r.draft], [current === "idle" ? "menu" : current, MID_BOOKING], `${current}: ${text}`);
    }
  }
});

test("the area question is asked again after an answer or a photo, not the main menu", () => {
  const r = step("details_area", { visitType: "site", name: "Rupal" }, { media: true }, NOW);
  assert.match((r.replies.at(-1) as { body: string }).body, /Which area/);
});

test("tapping the website's WhatsApp link again starts over", () => {
  const draft = { visitType: "site" as const, service: "kitchen", budget: "5-10" };
  const r = step("details", draft, { text: "Hi THE FURN, I'd like to visit the studio to see more." });
  assert.deepEqual([r.step, r.draft], ["menu", {}]);
});

test("a question at the name step is answered, not taken as a name", () => {
  const draft = { visitType: "site" as const, service: "kitchen", budget: "5-10" };
  for (const text of ["Hi, how much does a modular kitchen cost?", "Hello I want to know the price"]) {
    const r = step("details", draft, { text });
    assert.deepEqual([r.replies[0].kind, r.step, r.draft], ["ai", "details", draft], text);
  }
});

test("a day that has passed can't be confirmed: the customer picks a new one and keeps the rest", () => {
  const later = new Date("2026-12-01T06:30:00Z");
  const { day: _day, slot: _slot, ...rest } = { ...MID_BOOKING, rebook: 7 };
  for (const [current, msg] of [["confirm", { replyId: "confirm_yes" }], ["confirm", { text: "yes" }], ["slot", { replyId: "slot_s1" }]] as const) {
    const r = step(current, { ...MID_BOOKING, rebook: 7 }, msg, later);
    assert.ok(!r.replies.some((x) => x.kind === "book"), current);
    assert.equal(r.replies.at(-1)?.kind, "list");
    assert.deepEqual([r.step, r.draft], ["day", rest]);
  }
});

test("a full name without an area is not split into name and area", () => {
  assert.deepEqual(parseNameArea("Rupal Shah"), { name: "Rupal Shah", area: "" });
  assert.deepEqual(parseNameArea("Rupal Shah Vesu"), { name: "Rupal Shah", area: "Vesu" });
  assert.deepEqual(parseNameArea("Rupal Shah mota varachha surat"), { name: "Rupal Shah", area: "mota varachha surat" });
  const r = step("details", { visitType: "site", service: "kitchen" }, { text: "Rupal Shah" }, NOW);
  assert.deepEqual([r.step, r.draft.name], ["details_area", "Rupal Shah"]);
});
