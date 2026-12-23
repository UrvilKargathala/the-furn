// Sends each WhatsApp booking into the Modusys CRM through the same signed webhook the website contact form uses
// (MODUSYS_WEBHOOK_URL + THEFURN_WEBHOOK_SECRET). Modusys files it under Leads → New; the note says it came from WhatsApp.
// Never throws, and logs status codes only (no customer details, no secret), so a booking is never lost over this.
import { createHmac } from "node:crypto";
import { booking, config } from "./config.js";

// Bot service ids → the website's enquiry types, so Modusys fills "Looking for" the same way
const INQUIRY_TYPE: Record<string, string> = {
  kitchen: "Modular kitchen",
  wardrobe: "Wardrobes",
  tv: "Living room & TV unit",
  bedroom: "Bedroom furniture",
  office: "Office furniture",
  dining: "Dining & crockery", // no longer offered; kept for chats started before the change
  home: "Complete interior",
  other: "Other",
};

export type CrmBooking = { id: number; phone: string; name: string; visitType: string; service: string; budget?: string; area: string; when: string; notes?: string };

export function crmPayload(b: CrmBooking, now = new Date()) {
  const lines = [
    `WhatsApp booking #${b.id}: ${b.visitType} visit`,
    `When: ${b.when}`,
    b.area && `Area: ${b.area}`,
    b.notes,
  ].filter(Boolean);
  const bud = booking.budgets.find((x) => x.id === b.budget);
  return {
    externalId: `whatsapp-booking-${b.id}`,
    submittedAt: now.toISOString(),
    name: b.name.trim().length >= 2 ? b.name.trim().slice(0, 120) : "WhatsApp customer",
    phone: `+${b.phone}`,
    city: b.area.slice(0, 120),
    inquiryType: INQUIRY_TYPE[b.service] ?? "Other",
    budgetLabel: bud && bud.id !== "unsure" ? bud.label : "Not given",
    tier: bud?.tier ?? "Not given",
    message: lines.join("\n").slice(0, 3000),
    pageUrl: "WhatsApp",
  };
}

export async function sendBookingToCrm(b: CrmBooking): Promise<void> {
  const { webhookUrl: url, webhookSecret: secret } = config.crm;
  if (!url || !secret) { console.warn(`CRM link off (url ${url ? "set" : "missing"}, secret ${secret ? "set" : "missing"}), booking #${b.id} not sent`); return; }
  const body = JSON.stringify(crmPayload(b));
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, attempt * 600));
    const ts = String(Date.now());
    const sig = createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
    try {
      const res = await fetch(url, {
        method: "POST", body, signal: AbortSignal.timeout(8000),
        headers: { "Content-Type": "application/json", "X-TheFurn-Timestamp": ts, "X-TheFurn-Signature": sig },
      });
      if (res.ok) { console.log(`CRM: booking #${b.id} sent to Modusys (${res.status})`); return; }
      console.error("CRM webhook returned", res.status);
      if (res.status !== 429 && res.status < 500) return;
    } catch (e) {
      console.error("CRM webhook network error", e instanceof Error ? e.name : "unknown");
    }
  }
}
