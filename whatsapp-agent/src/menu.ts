// The booking menu as a pure state machine: (current step + draft + incoming message) -> replies + next state.
// No WhatsApp or database calls here, so it can be tested on its own. Typed text the menu can't use
// becomes an "ai" reply, which the handler sends to Claude.
import { booking, business } from "./config.js";
import type { Booked, Draft } from "./db.js";
import { bookableDays, prettyDay } from "./slots.js";

export type Reply =
  | { kind: "text"; body: string }
  | { kind: "buttons"; body: string; buttons: { id: string; title: string }[] }
  | { kind: "list"; body: string; button: string; rows: { id: string; title: string; description?: string }[] }
  | { kind: "ai"; question: string }
  | { kind: "book"; draft: Booked }
  | { kind: "handover"; reason: string };

export type Result = { replies: Reply[]; step: string; draft: Draft; optOut?: boolean };
export type Incoming = { text?: string; replyId?: string; media?: boolean };

// Words that start over, on their own or in a short message
const RESTART = /^(menu|start|book)\b/i;

// "Hi, Rupal, Vesu" when we asked for the name: a greeting (with any commas or emoji after it), then maybe "I am"
const GREETING = /^(?:(?:hi+|hello+|hey+|namaste|kem cho|jai shree krishna)(?![\p{L}\p{M}\p{N}])[\p{P}\p{S}\s\uFE0F]*)+/iu;
const INTRO = /^(?:i am|i['’]?m|my name is|this is|myself)\s+/i;
// What can follow a greeting that says nothing more ("Hello sir", "Hi good morning")
const GREETING_END = /^(?:(?:there|again|sir|madam|mam|maam|ji|team|the furn|good (?:morning|afternoon|evening|day))(?![\p{L}\p{M}\p{N}])[\p{P}\p{S}\s\uFE0F]*)*$/iu;
// What can follow a greeting without being a name
const NOT_DETAILS = /^(?:there|again|sir|madam|mam|maam|ji|team|the furn|good (?:morning|afternoon|evening|day)|what|how|when|where|why|which|who|is|are|do|does|can|could|will|would|i|we|need|want|looking|interested|price|cost|rate|quote|quotation|help|please|yes|no|ok|okay)(?![\p{L}\p{M}\p{N}])/iu;

// A whole message that just means "yes" (English, Hindi, Gujarati), typed instead of tapping Confirm
const YES = /^(y|yes|yeah|yep|ok|okay|sure|confirm|confirmed|ha|haa|haan|ji|हाँ|हां|हा|जी|ठीक है|હા|હાં|જી|બરાબર|ઓકે)( (please|confirm|ji|जी|જી))?$/i;
const isYes = (text: string) => /^👍\p{Emoji_Modifier}?$/u.test(text) || YES.test(text.normalize("NFC").replace(/[\p{P}\p{S}\s]+/gu, " ").trim());

const mainMenu = (greet: boolean): Reply => ({
  kind: "buttons",
  body: greet
    ? `Hello, welcome to ${business.name}, Surat. We design, build and install modular kitchens, wardrobes and complete home interiors.\n\nHow can we help?`
    : "How can we help?",
  buttons: [
    { id: "book_site", title: "Book site visit" },
    { id: "book_studio", title: "Visit our studio" },
    { id: "talk_team", title: "Talk to our team" },
  ],
});

const serviceList = (): Reply => ({
  kind: "list",
  body: "What are you planning?",
  button: "Choose",
  rows: booking.services.map((s) => ({ id: `svc_${s.id}`, title: s.label })),
});

const budgetList = (): Reply => ({
  kind: "list",
  body: "What budget do you have in mind?",
  button: "Choose budget",
  rows: booking.budgets.map((b) => ({ id: `bud_${b.id}`, title: b.label })),
});

export const dayList = (now?: Date): Reply => ({
  kind: "list",
  body: "Which day suits you? (Monday to Saturday)",
  button: "Pick a day",
  rows: bookableDays(now).slice(0, 10).map((d) => ({ id: `day_${d}`, title: prettyDay(d) })),
});

const slotButtons = (): Reply => ({
  kind: "buttons",
  body: "What time suits you?",
  buttons: booking.slots.map((s) => ({ id: `slot_${s.id}`, title: s.label })),
});

const askArea = (thanks = ""): Reply => ({ kind: "text", body: `${thanks}Which area is the site in? (for example: Vesu, Adajan, Pal)` });

const askDetails = (d: Draft): Reply => ({
  kind: "text",
  body: d.visitType === "site"
    ? "Please type your name and area, for example: Rupal, Vesu"
    : "Please type your name, for example: Rupal",
});

export function summary(d: Draft): string {
  const svc = booking.services.find((s) => s.id === d.service)?.label ?? d.service;
  const slot = booking.slots.find((s) => s.id === d.slot)?.label ?? d.slot;
  const where = d.visitType === "site" ? `Site visit, ${d.area}` : "Studio visit, Pal Gam";
  const bud = booking.budgets.find((b) => b.id === d.budget)?.label;
  return `${where}\n${svc}${bud ? `\nBudget: ${bud}` : ""}\n${prettyDay(d.day!)}, ${slot}\nName: ${d.name}`;
}

export const confirm = (d: Draft): Reply => ({
  kind: "buttons",
  body: `Please confirm:\n\n${summary(d)}`,
  buttons: [
    { id: "confirm_yes", title: "Confirm" },
    { id: "confirm_change", title: "Change" },
  ],
});

/** The reply that re-asks the current step (after an AI answer or an unclear message) */
export function reprompt(step: string, draft: Draft, now?: Date): Reply {
  switch (step) {
    case "service": return serviceList();
    case "budget": return budgetList();
    case "details": return askDetails(draft);
    case "details_area": return askArea();
    case "day": return dayList(now);
    case "slot": return slotButtons();
    case "confirm": return confirm(draft);
    default: return mainMenu(false);
  }
}

// Areas and cities we can recognise at the end of "Rupal Shah Vesu". Anything else is asked for, so a surname is
// never saved as the area. Left out on purpose: Sachin, which is also a first name.
const AREAS = [
  "Abrama", "Adajan", "Althan", "Amroli", "Athwa", "Athwalines", "Begampura", "Bharthana", "Bhatar", "Bhestan", "City Light", "Citylight",
  "Dindoli", "Dumas", "Dumas Road", "Ghod Dod Road", "Ghoddod Road", "Godadara", "Hazira", "Ichchhapor", "Jahangirabad", "Jahangirpura",
  "Kamrej", "Kapodra", "Katargam", "Kosad", "Limbayat", "Magdalla", "Majura Gate", "Mota Varachha", "Nana Varachha", "Nanpura", "Olpad", "Pal",
  "Pal Gam", "Palanpur", "Pandesara", "Parle Point", "Parvat Patiya", "Pasodara", "Piplod", "Puna Gam", "Rander", "Ring Road", "Rundh",
  "Sagrampura", "Salabatpura", "Sarthana", "Simada", "Udhna", "Ugat", "Umra", "Utran", "Varachha", "Variav", "Ved Road", "Vesu", "VIP Road", "Yogi Chowk",
  "Surat", "Ahmedabad", "Ankleshwar", "Bardoli", "Baroda", "Bharuch", "Hyderabad", "Mumbai", "Navi Mumbai", "Navsari", "Pune", "Vadodara", "Valsad", "Vapi",
].join("|");
const NAME_THEN_AREA = new RegExp(`^(.+?) ((?:${AREAS})(?: (?:${AREAS}))*)$`, "i");

/** Split "Rupal, Vesu" / "Rupal from Vesu" / "Rupal Shah Vesu" into name and area ("" when no area is given) */
export function parseNameArea(text: string): { name: string; area: string } {
  const t = text.trim().replace(/\s+/g, " ");
  const parts = t.split(/\s*(?:,|-|\bfrom\b|\bin\b)\s*/i).filter(Boolean);
  if (parts.length >= 2) return { name: parts[0], area: parts.slice(1).join(", ") };
  const [, name, area] = NAME_THEN_AREA.exec(t) ?? [];
  return area ? { name, area } : { name: t, area: "" };
}

/** For a booking whose day can no longer be booked (the customer came back to an old chat): ask for a new day, keep the rest */
function askNewDay({ day: _day, slot: _slot, ...rest }: Draft, now?: Date): Result {
  return { replies: [{ kind: "text", body: "Sorry, that day can no longer be booked. Please pick another one." }, dayList(now)], step: "day", draft: rest };
}

const BOOKING_STEPS = ["service", "budget", "details", "details_area", "day", "slot", "confirm"];

/** The name or area without a greeting in front of it, or "" when the message is not an answer */
function withoutGreeting(text: string): string {
  const rest = text.replace(GREETING, "").replace(INTRO, "").trim();
  return !/^\p{L}/u.test(rest) || rest.includes("?") || RESTART.test(rest) || NOT_DETAILS.test(rest) ? "" : rest;
}

export function step(current: string, draft: Draft, msg: Incoming, now?: Date): Result {
  const text = msg.text?.trim() ?? "";
  const id = msg.replyId ?? "";

  if (/^stop$/i.test(text)) {
    return { replies: [{ kind: "text", body: "Understood. We won't send reminders or follow-ups unless you book a new visit. Message us any time if you need us." }], step: "idle", draft: {}, optOut: true };
  }
  if (msg.media) {
    return { replies: [{ kind: "text", body: `Thank you for sending this. Our team will take a look and contact you from +91 99256 18895.` }, { kind: "handover", reason: "Customer sent a photo, voice note or file" }, reprompt(current, draft, now)], step: current, draft };
  }
  const greeted = GREETING.test(text);
  const afterGreeting = text.replace(GREETING, "").trim();
  const asksDetails = current === "details" || current === "details_area";
  // A greeting on its own must not throw a half-finished booking away
  if (greeted && GREETING_END.test(afterGreeting) && BOOKING_STEPS.includes(current)) {
    return { replies: [{ kind: "text", body: "Hello! Let's carry on with your visit request. To start over, type MENU." }, reprompt(current, draft, now)], step: current, draft };
  }
  // The website's WhatsApp links start with "Hi THE FURN, ..."
  const websiteLink = asksDetails && greeted && /^the furn\b/i.test(afterGreeting);
  if ((greeted && GREETING_END.test(afterGreeting)) || websiteLink || (RESTART.test(afterGreeting) && text.split(/\s+/).length <= 4)) {
    return { replies: [mainMenu(true)], step: "menu", draft: {} };
  }
  // The name or area, or "" when it is a question instead
  const typed = asksDetails && greeted ? withoutGreeting(text) : text;

  // Button and list taps
  if (id === "book_site" || id === "book_studio") {
    const d: Draft = { visitType: id === "book_site" ? "site" : "studio" };
    return { replies: [serviceList()], step: "service", draft: d };
  }
  if (id === "talk_team") {
    return { replies: [{ kind: "text", body: `Thank you. Our team is on WhatsApp at +91 99256 18895. Tap to chat with them: ${business.teamChat} or call that number. Hours: ${business.hours}.` }, { kind: "handover", reason: "Customer asked to talk to the team" }], step: "idle", draft: {} };
  }
  if (id.startsWith("svc_") && current === "service") {
    const d = { ...draft, service: id.slice(4) };
    return { replies: [budgetList()], step: "budget", draft: d };
  }
  if (id.startsWith("bud_") && current === "budget") {
    const budget = id.slice(4);
    if (!booking.budgets.some((b) => b.id === budget)) return { replies: [budgetList()], step: "budget", draft };
    const d = { ...draft, budget };
    return { replies: [askDetails(d)], step: "details", draft: d };
  }
  if (id.startsWith("day_") && current === "day") {
    const day = id.slice(4);
    if (!bookableDays(now).includes(day)) return { replies: [dayList(now)], step: "day", draft };
    return { replies: [slotButtons()], step: "slot", draft: { ...draft, day } };
  }
  if (id.startsWith("slot_") && current === "slot") {
    if (!draft.day || !bookableDays(now).includes(draft.day)) return askNewDay(draft, now);
    const d = { ...draft, slot: id.slice(5) };
    return { replies: [confirm(d)], step: "confirm", draft: d };
  }
  if (current === "confirm" && (id === "confirm_yes" || isYes(text))) {
    if (!draft.day || !bookableDays(now).includes(draft.day)) return askNewDay(draft, now);
    const d = draft as Booked;
    return {
      replies: [
        { kind: "book", draft: d },
        { kind: "text", body: d.visitType === "site"
          ? `Thank you, ${d.name}. We have received your site visit request:\n\n${summary(d)}\n\nIt is not confirmed yet. Our team is checking this time and we will reply here shortly.`
          : `Thank you, ${d.name}. Your request is noted:\n\n${summary(d)}\n\nOur team will confirm on WhatsApp from +91 99256 18895 shortly.\n\nStudio: ${business.studio}\n${business.maps}` },
      ],
      step: "idle",
      draft: { booked: true },
    };
  }
  // Confirm tapped again, for example because our thank-you did not arrive
  if (id === "confirm_yes" && draft.booked) {
    return { replies: [{ kind: "text", body: "We already have your visit request, so there is no need to confirm again. Our team will contact you about it." }], step: current, draft };
  }
  if (id === "confirm_change" && current === "confirm") {
    return { replies: [serviceList()], step: "service", draft: { visitType: draft.visitType, ...(draft.rebook ? { rebook: draft.rebook } : {}) } };
  }

  // Typed text the current step expects
  if (current === "details" && typed) {
    const { name, area } = draft.visitType === "site" ? parseNameArea(typed) : { name: typed, area: "" };
    if (draft.visitType === "site" && !area) return { replies: [askArea("Thanks! ")], step: "details_area", draft: { ...draft, name } };
    const d = { ...draft, name, area };
    return { replies: [dayList(now)], step: "day", draft: d };
  }
  if (current === "details_area" && typed) {
    const d = { ...draft, area: typed };
    return { replies: [dayList(now)], step: "day", draft: d };
  }

  // Anything else that was typed goes to the AI, then the menu continues where it was
  if (text) return { replies: [{ kind: "ai", question: text }, reprompt(current === "idle" ? "menu" : current, draft, now)], step: current === "idle" ? "menu" : current, draft };

  // A tap that doesn't fit the current step (an old message): show where we are
  return { replies: [reprompt(current, draft, now)], step: current, draft };
}
