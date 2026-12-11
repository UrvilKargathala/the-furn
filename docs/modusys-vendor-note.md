# Note for Modusys: vendor enquiries from thefurn.co

**Date:** 11 Dec 2026

## What changed on the website

The contact form at thefurn.co/contact now starts with a choice:

- **I want furniture / interiors** (customer, same as before)
- **I'm a vendor / supplier** (new)

Vendors fill in: name, phone, email (optional), state and city, **company name**, **what they supply**, GST number (optional), website or catalogue link (optional), and a message.

Direct link that opens the form with "vendor" already picked: `https://thefurn.co/contact?type=vendor`

## What Modusys receives

Same webhook, same signature (`X-TheFurn-Timestamp` and `X-TheFurn-Signature`), same JSON fields. **No new fields were added.** A vendor enquiry looks like this:

| Field | Customer enquiry (unchanged) | Vendor enquiry (new) |
|---|---|---|
| `inquiryType` | e.g. `Modular kitchen` | `Vendor – Plywood & boards` (always starts with `Vendor – `) |
| `tier` | `Essential` … `Ultra` / `Not given` | `Vendor` |
| `budgetLabel` | e.g. `₹5 – 10 lakh` | `Not applicable` |
| `message` | the visitor's message | first lines: `Company:`, `Supplies:`, `GST:`, `Website:`, then a blank line and the visitor's message |
| `name`, `phone`, `email`, `state`, `city`, `pageUrl`, `externalId`, `submittedAt` | same | same |

The supply categories are: Plywood & boards, Laminates & veneers, Hardware & fittings, Glass & mirrors, Lighting, Stone & tiles, Paint & finishes, Contractor / labour, Other.

## What we need from Modusys

1. **Accept these values.** If the webhook checks `inquiryType` or `tier` against a fixed list, add `Vendor – <category>` and `Vendor`. Otherwise vendor enquiries are rejected with a 422 and only arrive by email.
2. **Keep vendors out of the sales pipeline.** When `tier` is `Vendor`, mark the record as a vendor/supplier, not a customer lead. Don't count it in lead numbers and don't send it to the sales follow-up.
3. **Optional, later:** a proper Vendors list in Modusys with separate fields for company, supplies, GST and website. When that's ready, tell us the field names and we'll send them as their own fields instead of inside `message`.

## Backup

Every vendor enquiry is also emailed with the subject `[VENDOR] <Company> – <Category>`. Nothing is lost if Modusys rejects it.
