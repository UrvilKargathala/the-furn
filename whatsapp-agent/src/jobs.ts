// Daily jobs at 7 PM India time:
//  - reminder to customers with a visit tomorrow
//  - follow-up 2 days after a site visit
//  - Monday: last week's summary to the owner
// Outside the customer's 24-hour window Meta only delivers approved templates, so each send tries the template
// (once approved in Meta) and falls back to free text when the window is open. Opted-out chats are skipped.
import { booking, business, config } from "./config.js";
import { pool } from "./db.js";
import { sendTemplate, sendText } from "./meta.js";
import { istToday, prettyDay } from "./slots.js";

const RUN_HOUR_IST = 19;

type Row = { id: string; phone: string; name: string; visit_type: "site" | "studio"; day: string; slot: string; window_open: boolean };

const slotLabel = (id: string) => booking.slots.find((s) => s.id === id)?.label ?? id;

async function send(to: string, windowOpen: boolean, text: string, template: string, params: string[]): Promise<boolean> {
  try {
    if (windowOpen) await sendText(to, text);
    else await sendTemplate(to, template, params);
    return true;
  } catch (e) {
    console.error("job send failed", to, template, (e as Error).message);
    return false;
  }
}

const SELECT = `SELECT b.id, b.phone, b.name, b.visit_type, to_char(b.day,'YYYY-MM-DD') AS day, b.slot,
  (c.window_start > now() - interval '23 hours') AS window_open
  FROM bookings b JOIN chats c ON c.phone = b.phone
  WHERE NOT c.opted_out AND b.status <> 'cancelled'`;

export async function remindTomorrow(today = istToday()): Promise<number> {
  const { rows } = await pool.query<Row>(`${SELECT} AND NOT b.reminded AND b.day = $1::date + 1`, [today]);
  let n = 0;
  for (const r of rows) {
    const when = `${prettyDay(r.day)}, ${slotLabel(r.slot)}`;
    const text = r.visit_type === "site"
      ? `Hello ${r.name}, a reminder from ${business.name}: our team visits your site tomorrow, ${when}. Reply here if you need to change the time.`
      : `Hello ${r.name}, a reminder from ${business.name}: we look forward to seeing you at our studio tomorrow, ${when}.\n${business.studio}\n${business.maps}`;
    const ok = await send(r.phone, r.window_open, text, r.visit_type === "site" ? "visit_reminder_site" : "visit_reminder_studio", [r.name, when]);
    if (ok) { await pool.query("UPDATE bookings SET reminded = true WHERE id = $1", [r.id]); n++; }
  }
  return n;
}

export async function followUp(today = istToday()): Promise<number> {
  const { rows } = await pool.query<Row>(`${SELECT} AND NOT b.followed_up AND b.visit_type = 'site' AND b.day = $1::date - 2`, [today]);
  let n = 0;
  for (const r of rows) {
    const text = `Hello ${r.name}, thank you for having ${business.name} over. Do you have any questions about your design so far? Just reply here.`;
    const ok = await send(r.phone, r.window_open, text, "visit_follow_up", [r.name]);
    if (ok) { await pool.query("UPDATE bookings SET followed_up = true WHERE id = $1", [r.id]); n++; }
  }
  return n;
}

export async function weeklySummary(): Promise<string> {
  const q = await pool.query(`SELECT
    (SELECT count(*) FROM chats WHERE first_seen > now() - interval '7 days') AS new_chats,
    (SELECT count(*) FROM bookings WHERE created_at > now() - interval '7 days') AS bookings,
    (SELECT count(*) FROM bookings WHERE created_at > now() - interval '7 days' AND visit_type = 'site') AS site,
    (SELECT count(*) FROM bookings WHERE day BETWEEN current_date AND current_date + 6) AS upcoming`);
  const s = q.rows[0];
  const text = `${business.name} WhatsApp, last 7 days:\nNew chats: ${s.new_chats}\nVisit requests: ${s.bookings} (${s.site} site, ${s.bookings - s.site} studio)\nVisits in the next 7 days: ${s.upcoming}`;
  await send(config.ownerPhone, false, text, "weekly_summary", [String(s.new_chats), String(s.bookings), String(s.upcoming)]);
  return text;
}

/** Runs the daily jobs once a day at 7 PM IST (checked every 10 minutes; a jobs_run row stops double runs) */
export function startJobs(): void {
  const tick = async () => {
    const now = new Date();
    const ist = new Date(now.getTime() + 330 * 60_000);
    if (ist.getUTCHours() < RUN_HOUR_IST) return;
    const today = istToday(now);
    const claim = await pool.query("INSERT INTO jobs_run(day) VALUES ($1) ON CONFLICT DO NOTHING", [today]);
    if (claim.rowCount !== 1) return;
    const reminded = await remindTomorrow(today);
    const followed = await followUp(today);
    if (ist.getUTCDay() === 1) await weeklySummary();
    console.log(`daily jobs ${today}: ${reminded} reminders, ${followed} follow-ups`);
  };
  setInterval(() => tick().catch((e) => console.error("daily jobs failed", (e as Error).message)), 10 * 60_000);
  tick().catch((e) => console.error("daily jobs failed", (e as Error).message));
}
