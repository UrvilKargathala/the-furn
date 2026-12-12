// Monday summary as a private calendar feed. Google Calendar subscribes to
//   https://wa.thefurn.co/calendar/<CALENDAR_TOKEN>.ics
// and shows one event every Monday at 7 PM IST with the last 7 days' WhatsApp numbers.
// No Google login or API key is needed; the token in the URL is the only access control.
import { timingSafeEqual } from "node:crypto";
import { config } from "./config.js";
import { pool } from "./db.js";

const IST_MIN = 330;
const WEEKS = 12;

export type Week = { monday: string; chats: number; bookings: number; site: number; upcoming: number };

/** The last `n` Mondays (YYYY-MM-DD, IST) whose 7 PM has already passed, newest first */
export function pastMondays(now: Date, n = WEEKS): string[] {
  const ist = new Date(now.getTime() + IST_MIN * 60_000);
  const back = (ist.getUTCDay() + 6) % 7; // days since Monday
  const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - back));
  if (back === 0 && ist.getUTCHours() < 19) d.setUTCDate(d.getUTCDate() - 7);
  return Array.from({ length: n }, (_, i) => new Date(d.getTime() - i * 7 * 86_400_000).toISOString().slice(0, 10));
}

export async function weeks(now = new Date()): Promise<Week[]> {
  const out: Week[] = [];
  for (const monday of pastMondays(now)) {
    // The week ends at Monday 7 PM IST (13:30 UTC)
    const end = `${monday}T13:30:00Z`;
    const { rows } = await pool.query(
      `SELECT
        (SELECT count(*) FROM chats WHERE first_seen >= $1::timestamptz - interval '7 days' AND first_seen < $1::timestamptz)::int AS chats,
        (SELECT count(*) FROM bookings WHERE created_at >= $1::timestamptz - interval '7 days' AND created_at < $1::timestamptz)::int AS bookings,
        (SELECT count(*) FROM bookings WHERE created_at >= $1::timestamptz - interval '7 days' AND created_at < $1::timestamptz AND visit_type = 'site')::int AS site,
        (SELECT count(*) FROM bookings WHERE status <> 'cancelled' AND day BETWEEN $2::date AND $2::date + 6)::int AS upcoming`,
      [end, monday],
    );
    out.push({ monday, ...rows[0] });
  }
  return out;
}

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** RFC 5545 calendar with one 15-minute event per week at Monday 7 PM IST */
export function buildIcs(list: Week[], now = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The Furn//WhatsApp summary//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:The Furn WhatsApp – weekly", "X-WR-TIMEZONE:Asia/Kolkata", "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
  ];
  for (const w of list) {
    const start = new Date(`${w.monday}T13:30:00Z`);
    const studio = w.bookings - w.site;
    lines.push(
      "BEGIN:VEVENT",
      `UID:weekly-${w.monday}@wa.thefurn.co`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(new Date(start.getTime() + 15 * 60_000))}`,
      `SUMMARY:${esc(`The Furn WhatsApp: ${w.chats} new chats, ${w.bookings} visit requests`)}`,
      `DESCRIPTION:${esc(`Last 7 days:\nNew chats: ${w.chats}\nVisit requests: ${w.bookings} (${w.site} site, ${studio} studio)\nVisits booked for the next 7 days: ${w.upcoming}`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

/** Constant-time token check; the feed is off when no token is set */
export function tokenOk(given: string): boolean {
  const want = config.calendarToken;
  if (!want || given.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(want));
}
