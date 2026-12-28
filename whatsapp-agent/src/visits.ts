// Site visits are only confirmed by the team: the team number gets each request with Available / Not available,
// and the customer hears the answer from the bot. Flow and rules: ../docs/whatsapp-site-visit-confirmation.md
import { booking } from "./config.js";
import { confirmedVisits, confirmVisit, declineVisit, getVisit, markAsked, pendingVisits, saveChat, windowOpen, type Chat, type Visit } from "./db.js";
import { dayList } from "./menu.js";
import { oneLine, sendButtons, sendList, sendTemplate, sendText, type Button, type Inbound } from "./meta.js";
import { bookableDays, istToday, prettyDay, visitStarted, workingHours } from "./slots.js";
import { alertTeam, teamPhone } from "./team.js";

const REMIND_AFTER_MS = 2 * 60 * 60_000;
const MAX_REMINDERS = 3; // unless the visit is on the next working day
const NAME_STEP = "rep_name";

const clip = (s: string, max = 60) => { const t = oneLine(s); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };
const when = (v: Visit) => `${prettyDay(v.day)}, ${booking.slots.find((s) => s.id === v.slot)?.label ?? v.slot}`;
const answerButtons = (id: number): Button[] => [{ id: `visit_yes_${id}`, title: "Available" }, { id: `visit_no_${id}`, title: "Not available" }];

/** Ask the team whether someone is available. `reminder` asks again about a request nobody answered. */
export async function askTeam(id: number, reminder = false): Promise<boolean> {
  const to = teamPhone();
  const v = await getVisit(id);
  if (!to || v?.status !== "pending") return false;
  const others = (await confirmedVisits(v.day, v.slot)).map((o) => `${clip(o.name, 30)}, ${clip(o.area, 30)}${o.rep_name ? ` (${o.rep_name})` : ""}`);
  const details = [
    `${reminder ? "REMINDER, NOT ANSWERED YET: " : "NEW "}SITE VISIT REQUEST #${v.id}`,
    `Name: ${clip(v.name)}`,
    `Phone: +${v.phone}`,
    `Area: ${clip(v.area)}`,
    `Need: ${booking.services.find((s) => s.id === v.service)?.label ?? v.service}`,
    `Budget: ${booking.budgets.find((b) => b.id === v.budget)?.label ?? "-"}`,
    `When: ${when(v)}`,
    `Already confirmed for this time: ${others.length ? others.slice(0, 5).join("; ") : "none"}`,
  ].join("\n");

  let ok = false;
  try {
    if (await windowOpen(to)) await sendButtons(to, `${details}\n\nIs someone available?`, answerButtons(v.id));
    else await sendTemplate(to, "site_visit_request", [oneLine(details)], answerButtons(v.id).map((b) => b.id));
    ok = true;
  } catch (e) {
    console.error("site visit request failed", v.id, (e as Error).message);
    // For example the template is not approved yet: a plain alert, answered by opening the chat
    ok = await alertTeam(`${details}\nTo answer, reply VISITS to this chat`);
  }
  if (ok) await markAsked(v.id, reminder ? 1 : 0);
  return ok;
}

async function tellCustomer(v: Visit, body: string, buttons: Button[], template: string, params: string[]): Promise<boolean> {
  try {
    if (!(await windowOpen(v.phone))) await sendTemplate(v.phone, template, params.map(oneLine), buttons.map((b) => b.id));
    else if (buttons.length) await sendButtons(v.phone, body, buttons);
    else await sendText(v.phone, body);
    return true;
  } catch (e) {
    console.error("site visit answer failed", v.id, (e as Error).message);
    return false;
  }
}

const unsent = (v: Visit) => `The message to ${clip(v.name)} could not be sent. Please contact them yourself: +${v.phone}`;

/** Why a request can't be answered now, or null when it can */
function blocked(v: Visit | undefined): string | null {
  if (!v) return "That site visit request was not found.";
  if (v.status === "confirmed") return `Site visit #${v.id} is already confirmed (${when(v)}${v.rep_name ? `, ${v.rep_name}` : ""}). To change it, please contact the customer: +${v.phone}`;
  if (v.status !== "pending") return `Site visit #${v.id} was already answered as not available. ${clip(v.name)} has been asked to pick another time.`;
  return null;
}

async function accept(team: string, id: number, rep: string): Promise<void> {
  const current = await getVisit(id);
  const problem = blocked(current) ?? (visitStarted(current!.day, current!.slot) ? started(current!) : null);
  const v = problem ? undefined : await confirmVisit(id, rep);
  await saveChat(team, { step: "idle", draft: {} });
  if (!v) return sendText(team, problem ?? "That request was just answered.");
  const who = rep ? `${rep} from our team` : "Our team";
  const sent = await tellCustomer(
    v,
    `Hello ${clip(v.name)}, your site visit is confirmed.\n\n${when(v)}\n${clip(v.area)}\n\n${who} will visit you. If you need to change the time, just reply here.`,
    [], "site_visit_confirmed", [clip(v.name), when(v), who],
  );
  await sendText(team, `Site visit #${v.id} is confirmed for ${when(v)}${rep ? ` with ${rep}` : ""}. ${sent ? `We have sent ${clip(v.name)} the confirmation.` : unsent(v)}`);
}

const started = (v: Visit) => `The time for site visit #${v.id} (${when(v)}) has already started, so it can't be confirmed here. Please contact ${clip(v.name)}: +${v.phone}`;

async function decline(team: string, id: number): Promise<void> {
  const problem = blocked(await getVisit(id));
  const v = problem ? undefined : await declineVisit(id);
  await saveChat(team, { step: "idle", draft: {} });
  if (!v) return sendText(team, problem ?? "That request was just answered.");
  const sent = await tellCustomer(
    v,
    `Hello ${clip(v.name)}, we're sorry, our team is not available for your site visit on ${when(v)}.\n\nPlease pick another day or time and we will check again.`,
    [{ id: `rebook_${v.id}`, title: "Pick another time" }, { id: "talk_team", title: "Talk to our team" }],
    "site_visit_new_time", [clip(v.name), when(v)],
  );
  await sendText(team, `Site visit #${v.id} is marked as not available. ${sent ? `We have asked ${clip(v.name)} to pick another time.` : unsent(v)}`);
}

// Replies that are clearly not a person's name, so they never reach the customer as one
const NOT_A_NAME = /^(y|yes|no|ok|okay|yep|sure|done|haa?n?|ji|na|nahi|not?|(not )?available|busy|cancel|change|confirm(ed)?|thanks?|thank you|visits?)$/i;
const SENTENCE = /\b(will|go|going|coming|can|visit|later|check|call|tomorrow|today|please)\b/i;
const isName = (s: string) => /^\p{L}[\p{L}\p{M} .'-]{1,39}$/u.test(s) && s.split(" ").length <= 4 && !NOT_A_NAME.test(s) && !SENTENCE.test(s);

/** Handles the team's answers and a customer picking a new time. False means: not about a site visit, carry on as usual. */
export async function handleVisitReply(m: Inbound, chat: Chat): Promise<boolean> {
  const [, action, num] = /^(visit_yes|visit_no|visit_noname|rebook)_(\d{1,15})$/.exec(m.replyId ?? "") ?? [];
  const id = Number(num);

  if (action === "rebook") {
    const v = await getVisit(id);
    if (!v || v.phone !== m.from) return false;
    if (v.status === "declined") {
      await saveChat(m.from, { step: "day", draft: { visitType: "site", service: v.service, budget: v.budget, name: v.name, area: v.area, rebook: v.id } });
      const days = dayList();
      if (days.kind === "list") await sendList(m.from, days.body, days.button, days.rows);
    } else {
      await sendText(m.from, v.status === "confirmed" ? `Your site visit is already confirmed for ${when(v)}.` : `We are already checking ${when(v)} for you and will confirm here shortly.`);
    }
    return true;
  }

  if (m.from !== teamPhone()) return false;
  const text = m.text?.trim() ?? "";

  if (action === "visit_no") { await decline(m.from, id); return true; }
  if (action === "visit_noname") { await accept(m.from, id, ""); return true; }
  if (action === "visit_yes") {
    const v = await getVisit(id);
    const problem = blocked(v) ?? (visitStarted(v!.day, v!.slot) ? started(v!) : null);
    if (problem) { await sendText(m.from, problem); return true; }
    await saveChat(m.from, { step: NAME_STEP, draft: { visitId: id } });
    await askName(m.from, v!);
    return true;
  }
  if (/^visits?$/i.test(text)) {
    const waiting = await pendingVisits(istToday());
    if (!waiting.length) await sendText(m.from, "No site visit requests are waiting for an answer.");
    for (const v of waiting.slice(0, 5)) await askTeam(v.id);
    if (waiting.length > 5) await sendText(m.from, `${waiting.length - 5} more are waiting. Reply VISITS again after answering these.`);
    return true;
  }
  if (chat.step === NAME_STEP && chat.draft.visitId && text && !/^(hi+|hello|hey|menu|stop)$/i.test(text)) {
    const name = text.replace(/\s+/g, " ");
    if (isName(name)) { await accept(m.from, chat.draft.visitId, name); return true; }
    const v = await getVisit(chat.draft.visitId);
    if (v?.status !== "pending") return false;
    await askName(m.from, v, "That doesn't look like a name. ");
    return true;
  }
  return false;
}

const askName = (team: string, v: Visit, prefix = "") =>
  sendButtons(team, `${prefix}Not confirmed yet. Send a name to confirm.\n\nWho will visit ${clip(v.name)} (${clip(v.area)}) on ${when(v)}? The customer will see the name you send.`, [{ id: `visit_noname_${v.id}`, title: "Send without name" }]);

/** Runs every 10 minutes: ask again about requests nobody answered. Returns how many reminders were sent. */
export async function remindTeam(now = new Date()): Promise<number> {
  if (!workingHours(now)) return 0;
  const nextWorkingDay = bookableDays(now)[0];
  let n = 0;
  for (const v of await pendingVisits(istToday(now))) {
    const never = !v.asked_at; // the first alert could not be sent
    if (!never && now.getTime() - new Date(v.asked_at!).getTime() < REMIND_AFTER_MS) continue;
    if (visitStarted(v.day, v.slot, now)) continue;
    if (v.nudges >= MAX_REMINDERS && v.day > nextWorkingDay) continue;
    if (await askTeam(v.id, !never)) n++;
  }
  return n;
}
