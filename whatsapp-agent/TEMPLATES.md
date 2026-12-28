# WhatsApp message templates

WhatsApp only delivers free-form messages within 24 hours of the person's last message. Reminders, follow-ups,
the Monday summary, and team alerts sent outside that window need these approved templates. The bot already
uses them by these exact names; it only needs Meta to approve them.

## How to submit (once per template)

1. developers.facebook.com → app **The Furn** → WhatsApp → **Templates** (or WhatsApp Manager → Message templates) → **Create template**.
2. **Category:** Utility. **Name:** exactly as below (lowercase, underscores). **Language:** English.
3. Paste the **Body**. For each `{{1}}`, `{{2}}`, … Meta asks for a sample: use the sample given.
4. No header or footer, and no buttons unless the template lists them. **Submit.** Approval usually takes minutes, sometimes up to a day.

Rules kept in these texts: no prices, never "free", no promises the team has not made.

---

### 1. `visit_reminder_site`
Sent at 7 PM the day before a site visit.

**Body**
```
Hello {{1}}, this is a reminder from The Furn: our team will visit your site tomorrow, {{2}}. If you need to change the time, just reply here.
```
Samples: `{{1}}` = `Rupal` · `{{2}}` = `Friday, 18 December, 10 AM – 1 PM`

### 2. `visit_reminder_studio`
Sent at 7 PM the day before a studio visit.

**Body**
```
Hello {{1}}, this is a reminder from The Furn: we look forward to seeing you at our studio tomorrow, {{2}}. Studio: 220, 219 Sumerru Business Corner, near Park Inn by Radisson Blue, Pal Gam, Surat 394510. Map: https://maps.app.goo.gl/4Uj64GrYCCQEvjfF9
```
Samples: `{{1}}` = `Rupal` · `{{2}}` = `Friday, 18 December, 2 PM – 5 PM`

### 3. `visit_follow_up`
Sent 2 days after a site visit.

**Body**
```
Hello {{1}}, thank you for having The Furn over. Do you have any questions about your design so far? Just reply here and our team will help.
```
Sample: `{{1}}` = `Rupal`

### 4. `weekly_summary`
Sent to the alert number every Monday at 7 PM.

**Body**
```
Your weekly account update from The Furn WhatsApp: {{1}} new chats, {{2}} visit requests and {{3}} visits booked for the next 7 days. Reply to see the details.
```
Samples: `{{1}}` = `12` · `{{2}}` = `4` · `{{3}}` = `3`

Not used: the Monday summary is posted to Slack #website-seo instead (owner's choice, 12 Dec 2026). Kept for reference: Meta's check classes any weekly stats message as Marketing and would reject it as Utility. Meta also rejects a variable at the very end of a body, so the first wording was changed.

### 5. `team_alert`
Sent to the alert number for new bookings and "please reply" handovers when that number has not messaged the bot in the last 24 hours.

**Body**
```
New alert from The Furn WhatsApp: {{1}}. Please follow up with the customer.
```
Sample: `{{1}}` = `NEW BOOKING #4 · Name: Rupal · Phone: +919800000000 · Type: site visit · Need: Modular kitchen · Area: Vesu · When: Friday, 18 December, 10 AM – 1 PM`

### 6. `site_visit_request`
Sent to the alert number for each new site visit request when that number has not messaged the bot in the last 24 hours. Until it is approved, `team_alert` is sent instead and the team replies `VISITS` to answer.

**Body**
```
A customer has requested a site visit from The Furn: {{1}}. Is someone from our team available at this time?
```
**Buttons** (Quick reply, in this order): `Available` · `Not available`

Sample: `{{1}}` = `NEW SITE VISIT REQUEST #4 · Name: Rupal · Phone: +919800000000 · Area: Vesu · Need: Modular kitchen · Budget: ₹5 – 10 lakh · When: Fri, 18 Dec, 10 AM – 1 PM · Already confirmed for this time: none`

### 7. `site_visit_confirmed`
Sent to the customer when the team confirms more than 24 hours after the customer's last message.

**Body**
```
Hello {{1}}, your site visit from The Furn is confirmed for {{2}}. {{3}} will visit you. If you need to change the time, just reply here.
```
Samples: `{{1}}` = `Rupal` · `{{2}}` = `Fri, 18 Dec, 10 AM – 1 PM` · `{{3}}` = `Asha from our team`

### 8. `site_visit_new_time`
Sent to the customer when the team is not available, more than 24 hours after the customer's last message.

**Body**
```
Hello {{1}}, we're sorry, our team is not available for your site visit on {{2}}. Please pick another day or time below and we will check again.
```
**Buttons** (Quick reply, in this order): `Pick another time` · `Talk to our team`

Samples: `{{1}}` = `Rupal` · `{{2}}` = `Fri, 18 Dec, 10 AM – 1 PM`

---

After approval, nothing else is needed: the bot picks templates by name. If Meta rejects one, send me the reason and I'll adjust the wording (and the bot) to match.
