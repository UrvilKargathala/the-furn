# Site visit confirmation on WhatsApp

Agreed 28 Dec 2026. Applies to the bot in `whatsapp-agent/`.

## Why

Customers pick a day and time for a site visit, but nobody checked who was free, and a reminder went out the
evening before even when no one had confirmed. A visit should count as confirmed only after someone from
The Furn says they are available, and the customer should then hear it from the bot.

## What happens

1. The customer books as before and is told the request is received, not confirmed. The visit is saved as `pending`.
2. The team number (`OWNER_PHONE`) gets the request with **Available** and **Not available**, plus the visits already confirmed for that time.
3. **Available:** the bot asks who will visit (or "Send without name"), marks the visit `confirmed` and tells the customer.
4. **Not available:** the visit becomes `declined` and the customer can tap **Pick another time**. The new time updates the same booking and goes back to the team.
5. **No answer:** the team is asked again every 2 hours in working hours: 3 times, or until answered when the visit is on the next working day.
6. The team can reply `VISITS` at any time to see requests still waiting.

The evening reminder and the follow-up skip visits that are `pending` or `declined`. Studio visits do not change.

## Rules

- Only the team number can answer a request. Only the customer who booked can pick a new time.
- A request is answered once. Later taps on old buttons change nothing and say so. A visit that has already started can't be confirmed.
- If the customer's message can't be sent, the team is told to contact them.
- Outside Meta's 24-hour window the bot uses templates (`TEMPLATES.md`, 6 to 8). Until `site_visit_request` is approved, the team gets the existing `team_alert`, which asks them to reply `VISITS`.
- Bookings go to the CRM as before, in the same format. Confirmations and new times are not sent to it.

## Approaches considered

- **The team taps to answer (chosen):** no calendar to keep up to date, and it is right even when plans change.
- **A calendar of who is free:** instant confirmation, but wrong as soon as someone forgets to update it.
- **Each representative's own number:** names the person automatically, but needs every number kept in the settings. Can be added later.

## Build order

1. `db.ts`, `config.ts`, `slots.ts`: visit status, representative's name, when the team was last asked.
2. `meta.ts`: templates with buttons, and reading taps on them.
3. `team.ts`, `visits.ts`: ask the team, handle answers, tell the customer, remind the team.
4. `handler.ts`, `menu.ts`, `jobs.ts`: connect it. The customer's reply no longer waits for the CRM or the team alert.
5. Tests: whole conversations in `visits.test.ts`, then the same against a real Postgres.
