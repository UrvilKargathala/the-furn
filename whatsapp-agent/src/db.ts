// Postgres on the office server: chats (menu state, history, pauses, opt-outs), bookings, handled message IDs.
import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 5 });

export async function migrate(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chats (
      phone        text PRIMARY KEY,
      name         text NOT NULL DEFAULT '',
      step         text NOT NULL DEFAULT 'idle',
      draft        jsonb NOT NULL DEFAULT '{}'::jsonb,
      history      jsonb NOT NULL DEFAULT '[]'::jsonb,
      window_start timestamptz,
      paused_until timestamptz,
      opted_out    boolean NOT NULL DEFAULT false,
      first_seen   timestamptz NOT NULL DEFAULT now(),
      updated_at   timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id          bigserial PRIMARY KEY,
      phone       text NOT NULL,
      name        text NOT NULL,
      visit_type  text NOT NULL CHECK (visit_type IN ('site','studio')),
      service     text NOT NULL,
      area        text NOT NULL DEFAULT '',
      day         date NOT NULL,
      slot        text NOT NULL,
      notes       text NOT NULL DEFAULT '',
      status      text NOT NULL DEFAULT 'requested',
      reminded    boolean NOT NULL DEFAULT false,
      followed_up boolean NOT NULL DEFAULT false,
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS budget text NOT NULL DEFAULT '';
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS rep_name text NOT NULL DEFAULT '';
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS asked_at timestamptz;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS nudges int NOT NULL DEFAULT 0;
    CREATE INDEX IF NOT EXISTS bookings_day ON bookings(day);
    CREATE TABLE IF NOT EXISTS jobs_run (
      day date PRIMARY KEY,
      at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS once_done (
      key text PRIMARY KEY,
      at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS handled (
      message_id text PRIMARY KEY,
      at         timestamptz NOT NULL DEFAULT now()
    );
  `);
}

/** `rebook`: the declined site visit being moved to a new time. `visitId`: the request a team member is answering. `booked`: this chat's last booking is saved. */
export type Draft = { visitType?: "site" | "studio"; service?: string; budget?: string; name?: string; area?: string; day?: string; slot?: string; rebook?: number; visitId?: number; booked?: boolean };
/** A finished booking: everything required except budget (bookings made by typed chat may not have one) */
export type Booked = Required<Omit<Draft, "budget" | "rebook" | "visitId" | "booked">> & { budget?: string; rebook?: number };
export type Turn = { role: "user" | "assistant"; content: string };
export type Chat = { phone: string; name: string; step: string; draft: Draft; history: Turn[]; paused_until: Date | null; opted_out: boolean };

/** True the first time a message ID is seen (Meta can deliver the same message twice) */
export async function firstTime(messageId: string): Promise<boolean> {
  const r = await pool.query("INSERT INTO handled(message_id) VALUES ($1) ON CONFLICT DO NOTHING", [messageId]);
  return r.rowCount === 1;
}

/** Load (or create) the chat; every customer message reopens the 24-hour window */
export async function touchChat(phone: string, name: string): Promise<Chat> {
  const r = await pool.query(
    `INSERT INTO chats(phone, name, window_start) VALUES ($1, $2, now())
     ON CONFLICT (phone) DO UPDATE SET window_start = now(), updated_at = now(),
       name = CASE WHEN $2 <> '' THEN $2 ELSE chats.name END
     RETURNING phone, name, step, draft, history, paused_until, opted_out`,
    [phone, name],
  );
  return r.rows[0];
}

type Patch = { step?: string; draft?: Draft; history?: Turn[]; opted_out?: boolean; paused_until?: Date | null };

export async function saveChat(phone: string, patch: Patch): Promise<void> {
  const sets: string[] = [];
  const vals: unknown[] = [phone];
  for (const [k, v] of Object.entries(patch)) {
    vals.push(k === "draft" || k === "history" ? JSON.stringify(v) : v);
    sets.push(`${k} = $${vals.length}`);
  }
  if (!sets.length) return;
  await pool.query(`UPDATE chats SET ${sets.join(", ")}, updated_at = now() WHERE phone = $1`, vals);
}

/** A team member replied by hand: keep the bot quiet in this chat for a while */
export async function pauseChat(phone: string, hours: number): Promise<void> {
  await pool.query(
    `INSERT INTO chats(phone, paused_until) VALUES ($1, now() + make_interval(hours => $2::int))
     ON CONFLICT (phone) DO UPDATE SET paused_until = now() + make_interval(hours => $2::int), updated_at = now()`,
    [phone, hours],
  );
}

export type NewBooking = { phone: string; name: string; visitType: "site" | "studio"; service: string; budget?: string; area: string; day: string; slot: string; notes?: string };

export async function addBooking(b: NewBooking): Promise<number> {
  const r = await pool.query(
    `INSERT INTO bookings(phone, name, visit_type, service, area, day, slot, notes, budget, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [b.phone, b.name, b.visitType, b.service, b.area, b.day, b.slot, b.notes ?? "", b.budget ?? "", b.visitType === "site" ? "pending" : "requested"],
  );
  return Number(r.rows[0].id);
}

/**
 * A site visit. Status: pending (waiting for the team), confirmed, declined (customer asked for another time).
 * Studio visits, and site visits booked before this existed, are "requested".
 */
export type Visit = { id: number; phone: string; name: string; service: string; budget: string; area: string; day: string; slot: string; status: string; rep_name: string; asked_at: Date | null; nudges: number };
const VISIT = "id, phone, name, service, budget, area, to_char(day,'YYYY-MM-DD') AS day, slot, status, rep_name, asked_at, nudges";
const toVisit = (r: Visit | undefined): Visit | undefined => (r ? { ...r, id: Number(r.id) } : undefined);

export async function getVisit(id: number): Promise<Visit | undefined> {
  return toVisit((await pool.query(`SELECT ${VISIT} FROM bookings WHERE id = $1 AND visit_type = 'site'`, [id])).rows[0]);
}

/** Undefined when someone already answered the request */
export async function confirmVisit(id: number, repName: string): Promise<Visit | undefined> {
  return toVisit((await pool.query(`UPDATE bookings SET status = 'confirmed', rep_name = $2 WHERE id = $1 AND visit_type = 'site' AND status = 'pending' RETURNING ${VISIT}`, [id, repName])).rows[0]);
}

export async function declineVisit(id: number): Promise<Visit | undefined> {
  return toVisit((await pool.query(`UPDATE bookings SET status = 'declined' WHERE id = $1 AND visit_type = 'site' AND status = 'pending' RETURNING ${VISIT}`, [id])).rows[0]);
}

/** Moves a declined visit to the customer's new time and puts it back in front of the team. False if it is no longer declined. */
export async function rebookVisit(id: number, b: NewBooking): Promise<boolean> {
  const r = await pool.query(
    `UPDATE bookings SET name = $3, service = $4, budget = $5, area = $6, day = $7, slot = $8, status = 'pending', asked_at = NULL, nudges = 0
     WHERE id = $1 AND phone = $2 AND visit_type = 'site' AND status = 'declined'`,
    [id, b.phone, b.name, b.service, b.budget ?? "", b.area, b.day, b.slot],
  );
  return r.rowCount === 1;
}

export async function confirmedVisits(day: string, slot: string): Promise<Visit[]> {
  return (await pool.query(`SELECT ${VISIT} FROM bookings WHERE visit_type = 'site' AND status = 'confirmed' AND day = $1 AND slot = $2 ORDER BY id`, [day, slot])).rows;
}

/** Requests nobody has answered, from today on, soonest visit first */
export async function pendingVisits(today: string): Promise<Visit[]> {
  return (await pool.query(`SELECT ${VISIT} FROM bookings WHERE visit_type = 'site' AND status = 'pending' AND day >= $1 ORDER BY bookings.day, slot, id`, [today])).rows.map((r) => toVisit(r)!);
}

export async function markAsked(id: number, reminders: number): Promise<void> {
  await pool.query("UPDATE bookings SET asked_at = now(), nudges = nudges + $2 WHERE id = $1", [id, reminders]);
}

/** True when this number messaged us in the last 23 hours, so a free-form message will be delivered. */
export async function windowOpen(phone: string): Promise<boolean> {
  const { rows } = await pool.query("SELECT window_start > now() - interval '23 hours' AS open FROM chats WHERE phone = $1", [phone]);
  return rows[0]?.open === true;
}

/** True the first time a key is claimed, false ever after (one-off actions that must survive restarts) */
export async function claimOnce(key: string): Promise<boolean> {
  const r = await pool.query("INSERT INTO once_done(key) VALUES ($1) ON CONFLICT DO NOTHING", [key]);
  return r.rowCount === 1;
}
