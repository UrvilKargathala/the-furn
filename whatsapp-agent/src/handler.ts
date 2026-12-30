// Runs one incoming WhatsApp message: skips repeats, paused or opted-out chats, steps the menu,
// then sends the replies, saves bookings and alerts the team.
import { booking, business, config } from "./config.js";
import { addBooking, firstTime, rebookVisit, saveChat, touchChat, type Booked, type Draft, type Turn } from "./db.js";
import { markRead, sendButtons, sendList, sanitizeProfileName, sendText, type Inbound } from "./meta.js";
import { confirm, step, summary, type Reply } from "./menu.js";
import { prettyDay } from "./slots.js";
import { answer } from "./ai.js";
import { sendBookingToCrm } from "./crm.js";
import { MAX_MESSAGE_CHARS, SlidingWindowLimiter, truncateText } from "./limits.js";
import { alertTeam } from "./team.js";
import { askTeam, handleVisitReply } from "./visits.js";

const HISTORY_TURNS = 20;

export const aiRateLimiter = new SlidingWindowLimiter([
  { windowMs: 60_000, max: 8 },
  { windowMs: 3_600_000, max: 30 },
  { windowMs: 86_400_000, max: 60 },
]);
/** Tell the team about a rate-limited customer at most once an hour */
export const limitAlerts = new SlidingWindowLimiter([{ windowMs: 3_600_000, max: 1 }]);

export const RATE_LIMIT_TEXT = `You've reached the message limit for our automated assistant. Please chat with our team directly on WhatsApp at ${business.phone}: ${business.teamChat}. Hours: ${business.hours}.`;

export async function handleInbound(m: Inbound): Promise<void> {
  if (!(await firstTime(m.id))) return;
  const chat = await touchChat(m.from, m.name);
  void markRead(m.id);

  if (await handleVisitReply(m, chat)) return;

  const text = m.text !== undefined ? truncateText(m.text, MAX_MESSAGE_CHARS) : undefined;

  // A team member is handling this chat, so stay quiet (STOP still works)
  const paused = chat.paused_until && new Date(chat.paused_until) > new Date();
  if (paused && !/^stop$/i.test(text?.trim() ?? "")) return;

  const result = step(chat.step, chat.draft ?? {}, { text, replyId: m.replyId, media: m.media });
  const history: Turn[] = [...(chat.history ?? [])];
  let pushedUserTurn = false;
  if (text) {
    history.push({ role: "user", content: text });
    pushedUserTurn = true;
  }

  const safeName = sanitizeProfileName(chat.name || m.name);
  let nextStep = result.step;
  let nextDraft: Draft = result.draft;

  // The team alert and the CRM can be slow, so they wait until the customer has a reply (and still run if a reply fails)
  const afterReply: (() => Promise<unknown>)[] = [];
  try {
    for (const r of result.replies) {
      if (r.kind === "ai" && config.anthropicKey && !aiRateLimiter.allow(m.from)) {
        if (pushedUserTurn) {
          history.pop();
          pushedUserTurn = false;
        }
        await sendText(m.from, RATE_LIMIT_TEXT);
        if (limitAlerts.allow(m.from)) {
          await alertTeam(`The Furn WhatsApp: please reply to +${m.from}${safeName ? ` (${safeName})` : ""}.\nReason: reached the AI message limit\nLast message: ${truncateText(r.question, 300)}`);
        }
        continue; // the menu still follows, so they can book a visit
      }
      const pendingBooking = await run(m.from, safeName, r, history, afterReply);
      // Booked: save that before the thank-you, so confirming again after a failed send can't book twice.
      // A new visit also turns reminders back on for someone who sent STOP earlier.
      if (r.kind === "book") await saveChat(m.from, { step: result.step, draft: result.draft, opted_out: false });
      if (pendingBooking) {
        nextStep = "confirm";
        // Keep a move to a new time attached to its original booking
        nextDraft = pendingBooking.visitType === "site" && result.draft.rebook ? { ...pendingBooking, rebook: result.draft.rebook } : pendingBooking;
        // Nothing is saved until the customer confirms, so tell the team now in case they never do (once per set of details)
        const details = summary(pendingBooking);
        if (chat.step !== "confirm" || summary(chat.draft) !== details) {
          await alertTeam(`VISIT REQUEST, NOT CONFIRMED YET - The Furn\nPhone: +${m.from}\n${details}\n\nThe customer has been asked to confirm. Please follow up if no booking alert arrives.`);
        }
        const confirmReply = confirm(pendingBooking);
        if (confirmReply.kind === "buttons") await sendButtons(m.from, confirmReply.body, confirmReply.buttons);
        break;
      }
    }

    await saveChat(m.from, {
      step: nextStep,
      draft: nextDraft,
      history: history.slice(-HISTORY_TURNS),
      ...(result.optOut ? { opted_out: true } : {}),
    });
  } finally {
    for (const task of afterReply) await task().catch((e) => console.error("after booking failed", (e as Error).message));
  }
}

async function run(to: string, name: string, r: Reply, history: Turn[], afterReply: (() => Promise<unknown>)[]): Promise<Booked | undefined> {
  switch (r.kind) {
    case "text":
      history.push({ role: "assistant", content: truncateText(r.body, MAX_MESSAGE_CHARS) });
      await sendText(to, r.body);
      return;
    case "buttons":
      await sendButtons(to, r.body, r.buttons);
      return;
    case "list":
      await sendList(to, r.body, r.button, r.rows);
      return;
    case "ai": {
      const a = await answer(r.question, history.slice(0, -1), name, to);
      history.push({ role: "assistant", content: truncateText(a.text, MAX_MESSAGE_CHARS) });
      await sendText(to, a.text);
      if (a.handover) await alertTeam(`The Furn WhatsApp: please reply to +${to}${name ? ` (${name})` : ""}.\nReason: ${a.handover}`);
      return a.booking;
    }
    case "book":
      afterReply.push(...(await saveBooking(to, r.draft)));
      return;
    case "handover":
      await alertTeam(`The Furn WhatsApp: please reply to +${to}${name ? ` (${name})` : ""}.\nReason: ${r.reason}`);
      return;
  }
}

/** Saves the booking and returns what is left to do once the customer has a reply: tell the team, then the CRM */
async function saveBooking(to: string, d: Booked, notes = ""): Promise<(() => Promise<unknown>)[]> {
  const row = { phone: to, name: d.name, visitType: d.visitType, service: d.service, budget: d.budget, area: d.area, day: d.day, slot: d.slot, notes };
  const { rebook } = d;
  // A new time for a declined site visit: same booking, and the CRM already has this customer
  if (rebook && d.visitType === "site" && (await rebookVisit(rebook, row))) return [() => askTeam(rebook)];

  const id = await addBooking(row);
  const svc = booking.services.find((s) => s.id === d.service)?.label ?? d.service;
  const slot = booking.slots.find((s) => s.id === d.slot)?.label ?? d.slot;
  const bud = booking.budgets.find((b) => b.id === d.budget)?.label ?? "-";
  const when = `${prettyDay(d.day)}, ${slot}`;
  return [
    d.visitType === "site"
      ? () => askTeam(id)
      : () => alertTeam(`NEW BOOKING #${id} - The Furn\nName: ${d.name}\nPhone: +${to}\nType: studio visit\nNeed: ${svc}\nBudget: ${bud}\nArea: ${d.area || "-"}\nWhen: ${when}\n\nPlease confirm with the customer.`),
    () => sendBookingToCrm({ id, phone: to, name: d.name, visitType: d.visitType, service: d.service, budget: d.budget, area: d.area, when, notes }),
  ];
}
