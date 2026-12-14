import { test } from "node:test";
import assert from "node:assert/strict";
import { crmPayload } from "./crm.js";

test("booking maps to the Modusys website-inquiry fields", () => {
  const p = crmPayload({ id: 7, phone: "919925618895", name: "Asha", visitType: "studio", service: "kitchen", area: "Adajan", when: "Tue 15 Dec, 2 PM – 5 PM" }, new Date("2026-12-14T07:00:00Z"));
  assert.equal(p.externalId, "whatsapp-booking-7");
  assert.equal(p.phone, "+919925618895");
  assert.equal(p.inquiryType, "Modular kitchen");
  assert.equal(p.pageUrl, "WhatsApp");
  assert.match(p.message, /^WhatsApp booking #7: studio visit\nWhen: Tue 15 Dec/);
});

test("short or missing names still pass Modusys validation", () => {
  const p = crmPayload({ id: 8, phone: "91999", name: " ", visitType: "site", service: "unknown", area: "", when: "x" });
  assert.equal(p.name, "WhatsApp customer");
  assert.equal(p.inquiryType, "Other");
  assert.doesNotMatch(p.message, /Area:/);
});

test("budget goes to Modusys with the website's tier", () => {
  const p = crmPayload({ id: 9, phone: "91999", name: "Asha", visitType: "site", service: "kitchen", budget: "10-20", area: "Vesu", when: "x" });
  assert.equal(p.budgetLabel, "₹10 – 20 lakh");
  assert.equal(p.tier, "Premium");
  const q = crmPayload({ id: 10, phone: "91999", name: "Asha", visitType: "site", service: "kitchen", budget: "unsure", area: "Vesu", when: "x" });
  assert.equal(q.budgetLabel, "Not given");
});
