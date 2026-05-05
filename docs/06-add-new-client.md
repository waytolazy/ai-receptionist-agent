# Adding a new paying client

The operational checklist. Once you've sold someone, this is the
30-minute setup. Do it the same way every time.

## Before the call (5 min)

Get from the client (in writing — email or text):

- [ ] Business name
- [ ] Industry / category
- [ ] Hours of operation per day
- [ ] List of services with price and duration
- [ ] Top 5-10 FAQs with the answers
- [ ] Booking rules ("don't book within 30 min of close", etc.)
- [ ] Their personal cell (for human transfer)
- [ ] Email where they want call summaries sent
- [ ] Calendar link (Calendly, Google, or "we'll text payment link")
- [ ] Preferred AI greeting phrasing
- [ ] What the AI should say when it can't help (fallback message)

## Step 1 — Add to admin (5 min)

1. Go to https://ai-receptionist-red.vercel.app/dashboard
2. **Add new business** → name + industry → Create
3. You're on the editor page. Fill in:
   - Receptionist phone (leave blank for now, fill after step 3)
   - Human transfer phone
   - Summary email
   - Calendar link
   - AI greeting
   - AI fallback message
4. Set business hours per day
5. Add each service (name, description, price, duration)
6. Add each FAQ (question + answer)
7. Booking rules in the textarea (one per line)
8. Save

**Copy the business UUID from the URL** — looks like
`/business/abc12345-1234-1234-1234-abc123456789`. You'll need it twice.

## Step 2 — Create the Vapi assistant (10 min)

1. Vapi → Assistants → **+ Create Assistant** → Inbound → English
2. Rename it to the business name
3. **Model**: Anthropic / Claude Haiku 4.5
4. **First Message**: paste their AI greeting
5. **System Prompt**: paste the template from
   [04-vapi-setup.md](04-vapi-setup.md), replacing the bracketed parts
   with the data you just entered. Don't forget to put the business UUID
   at the bottom under "WHEN BOOKING".
6. **Tools** tab → toggle on `book_appointment`
7. **Advanced** → Server URL:
   ```
   https://ai-receptionist-red.vercel.app/api/call-summary?business_id=<UUID>
   ```
8. **Advanced** → Server Messages: only `end-of-call-report` checked
9. **Publish**

## Step 3 — Buy + assign phone number (3 min)

1. Vapi → Phone Numbers → Buy Number → their area code → buy
2. Click the number → assign to the assistant from step 2
3. Copy the number, paste into the admin's "Receptionist phone" field, save

## Step 4 — Test calls (10 min)

Call the number from your cell. Check:

- [ ] AI uses the right greeting
- [ ] Quotes correct prices for at least 2 services
- [ ] Answers an FAQ correctly
- [ ] Books an appointment end-to-end (you book a fake one)
- [ ] Hangup → check Supabase `appointment_requests` and `call_logs` for new rows
- [ ] Email summary lands in the client's inbox (if you've set up Resend)

If anything is wrong, edit in admin → publish in Vapi → test again.

## Step 5 — Send the client the number (2 min)

Email them:

> Your AI receptionist is live at **[number]**. Call it from your phone
> right now and try booking — let me know if anything sounds off.
>
> When you're ready, set up call forwarding from your business number
> to this one. (See attached one-pager — or I can do it for you, takes
> 5 min.)
>
> Summaries will email to [their email] after every call.

## Step 6 — Send Stripe payment link (1 min)

If you haven't already collected payment, send the Stripe Payment Link
for $300/mo recurring. First month free if you promised that — set the
trial period in Stripe.

## Step 7 — Update prospects.csv

Mark them as `closed` in your prospects file so you stop emailing them.

## Per-client time investment

- Setup: 30 min
- Monitoring first week: 5 min/day to glance at call_logs
- Ongoing: 0 min unless they request changes

So 1 hour of work for $300/mo recurring. That's an $1800/hr effective
rate at scale. Worth doing right.
