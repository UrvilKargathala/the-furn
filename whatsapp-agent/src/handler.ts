// Runs one incoming WhatsApp message: skips repeats, paused or opted-out chats, steps the menu,
// then sends the replies, saves bookings and alerts the team.
import { booking, config, TEAM_PAUSE_HOURS } from "./config.js";
import { addBooking, firstTime, saveChat, touchChat, windowOpen, type Booked, type Draft, type Turn } from "./db.js";
import { markRead, sendButtons, sendList, oneLine, sanitizeProfileName, sendTemplate, sendText, type Inbound } from "./meta.js";
import { confirm, step, summary, type Reply } from "./menu.js";
import { prettyDay } from "./slots.js";
import { answer } from "./ai.js";
import { sendBookingToCrm } from "./crm.js";

const HISTORY_TURNS = 20;

export async function handleInbound(m: Inbound): Promise<void> {
  if (!(await firstTime(m.id))) return;
  const chat = await touchChat(m.from, m.name);
  void markRead(m.id);

  // A team member is handling this chat, so stay quiet (STOP still works)
  const paused = chat.paused_until && new Date(chat.paused_until) > new Date();
  if (paused && !/^stop$/i.test(m.text?.trim() ?? "")) return;

  const result = step(chat.step, chat.draft ?? {}, { text: m.text, replyId: m.replyId, media: m.media });
  const history: Turn[] = [...(chat.history ?? [])];
  if (m.text) history.push({ role: "user", content: m.text });

  const safeName = sanitizeProfileName(chat.name || m.name);
  let nextStep = result.step;
  let nextDraft: Draft = result.draft;

  for (const r of result.replies) {
    const pendingBooking = await run(m.from, safeName, r, history);
    if (pendingBooking) {
      nextStep = "confirm";
      nextDraft = pendingBooking;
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
}

async function run(to: string, name: string, r: Reply, history: Turn[]): Promise<Booked | undefined> {
  switch (r.kind) {
    case "text":
      history.push({ role: "assistant", content: r.body });
      await sendText(to, r.body);
      return;
    case "buttons":
      await sendButtons(to, r.body, r.buttons);
      return;
    case "list":
      await sendList(to, r.body, r.button, r.rows);
      return;
    case "ai": {
      const a = await answer(r.question, history.slice(0, -1), name);
      history.push({ role: "assistant", content: a.text });
      await sendText(to, a.text);
      if (a.handover) await alertTeam(`The Furn WhatsApp: please reply to +${to}${name ? ` (${name})` : ""}.\nReason: ${a.handover}`);
      return a.booking;
    }
    case "book":
      await saveBooking(to, r.draft);
      return;
    case "handover":
      await alertTeam(`The Furn WhatsApp: please reply to +${to}${name ? ` (${name})` : ""}.\nReason: ${r.reason}`);
      return;
  }
}

async function saveBooking(to: string, d: Booked, notes = ""): Promise<void> {
  const id = await addBooking({ phone: to, name: d.name, visitType: d.visitType, service: d.service, budget: d.budget, area: d.area, day: d.day, slot: d.slot, notes });
  const svc = booking.services.find((s) => s.id === d.service)?.label ?? d.service;
  const slot = booking.slots.find((s) => s.id === d.slot)?.label ?? d.slot;
  const bud = booking.budgets.find((b) => b.id === d.budget)?.label ?? "-";
  await sendBookingToCrm({ id, phone: to, name: d.name, visitType: d.visitType, service: d.service, budget: d.budget, area: d.area, when: `${prettyDay(d.day)}, ${slot}`, notes });
  await alertTeam(
    `NEW BOOKING #${id} - The Furn\nName: ${d.name}\nPhone: +${to}\nType: ${d.visitType} visit\nNeed: ${svc}\nBudget: ${bud}\nArea: ${d.area || "-"}\nWhen: ${prettyDay(d.day)}, ${slot}\n\nPlease confirm with the customer.`,
  );
}

/**
 * Team alert to OWNER_PHONE (set OWNER_PHONE=off to disable, e.g. when the bot runs on the owner number). Inside the owner's 24-hour window the full text is sent; outside it Meta drops
 * free-form messages without an error, so the approved "team_alert" template carries a one-line summary instead
 * (template parameters may not contain line breaks). Failures are logged, never thrown, so a customer's booking
 * is never lost because an alert failed.
 */
async function alertTeam(body: string): Promise<void> {
  const to = config.ownerPhone.replace(/\D/g, "");
  if (!to) {
    console.log("team alert off (OWNER_PHONE=off):", oneLine(body).slice(0, 120));
    return;
  }
  try {
    if (await windowOpen(to)) await sendText(to, body);
    else await sendTemplate(to, "team_alert", [oneLine(body)]);
  } catch (e) {
    console.error("team alert failed", (e as Error).message);
  }
}

