# Growth roadmap

What to build at each stage. Not what you *could* build — what you
should build to get to the next milestone.

## Stage 0 — You are here (zero clients)

**Goal**: First paying customer.

**Build**: nothing. The product is enough to demo.

**Do**:
- Record the 76-sec demo video
- Send 15-30 cold emails using the templates in [11-email-outreach.md](11-email-outreach.md)
- Set up Stripe Payment Link for $300/mo
- When someone bites, follow [06-add-new-client.md](06-add-new-client.md)

**Don't build yet**: auth, billing portal, multi-language, calendar
integration, fancy analytics. Wasted effort until you've validated
demand.

## Stage 1 — 1-3 clients

**Goal**: Don't churn them. Get to month 3 with all of them paying.

**Build**:
- Webhook secret (see [12-security-before-launch.md](12-security-before-launch.md))
- Admin password (Vercel deployment protection is fine)
- Resend domain verification so emails don't go to spam

**Do**:
- Watch every call summary. Manually call any caller the AI fumbled and apologize.
- Ask each client at week 2: "What's working? What's not?"
- Adjust their system prompt as you learn. Common issues: wrong service quoted, doesn't transfer when it should, books outside hours.
- Send Stripe invoice on day 31. Make sure it works.

**Don't build yet**: multi-tenant logins, white-label, reseller program.

## Stage 2 — 4-10 clients

**Goal**: Setup time per new client < 30 min. Stop being the bottleneck.

**Build**:
- **Per-client templates**: instead of writing every system prompt from scratch, build a Vapi assistant template per industry (auto detail, hair salon, dentist, etc.)
- **One-click clone**: button on the dashboard that creates a new business + duplicates the Vapi assistant + assigns a new number, all from the form
- **SMS confirmation to caller**: after a successful booking, Twilio Programmable Messaging sends "Thanks for booking [service] on [date] at [time] — [business name]"
- **Calendar sync**: Google Calendar API integration (not just Calendly link). Auto-create events from `appointment_requests`.

**Do**:
- Hire a VA on Upwork ($5-10/hr) to do prospect research and email-sending. Give them the templates.
- Ask happy clients for written testimonials. Put 3 on a one-page landing site (Carrd, $19/yr).
- Try expanding to a second vertical (hair salons? cleaning services?).

**Don't build yet**: client-facing dashboard, white-label, mobile app.

## Stage 3 — 11-25 clients

**Goal**: $5-7K MRR. Make this a real business.

**Build**:
- **Client-facing dashboard**: each client logs in, sees their own call_logs and appointment_requests. Adds Supabase Auth + RLS. They edit their own config (with an "approve" step you control).
- **Audit log**: track every config change so you can debug "the AI started doing X last Tuesday."
- **Analytics for clients**: "you got 47 calls this month, 31 booked, $9,300 in pipeline." Renewal becomes a layup.
- **Pricing tiers**: $300 Starter / $500 Pro (multi-language, SMS) / $750 Premium (custom voice cloning, full calendar sync)

**Do**:
- Move your sender from Gmail to a real domain on Google Workspace
- Add a referral program: client refers a friend, both get a free month
- Look at churn — why are people leaving? Fix that before adding features

**Don't build yet**: white-label reseller program, native mobile app, AI-powered "best response" suggestions.

## Stage 4 — 26-50 clients

**Goal**: $10-15K MRR. Hire someone.

**Build**:
- **White-label option** ($1000 setup + $500/mo/business): bigger agencies resell your AI under their own brand
- **Number management dashboard**: bulk-purchase Twilio numbers, auto-assign to new clients
- **Auto-sync from booking platforms**: if a client uses Square/Squarespace bookings, pull existing appointments to avoid double-booking

**Do**:
- Hire a part-time customer success person ($1500-2500/mo) to handle onboarding and support
- Productize: turn the docs in this folder into a real customer-facing knowledge base

## Stage 5 — 50+ clients

**Goal**: Decide if this is a lifestyle business or a venture.

You're probably at $20-40K MRR. Two paths:

**Lifestyle**: Optimize. Hire a VA, work 10 hours a week, take the cash.
Don't add complexity.

**Venture**: Raise a seed round. Build the multi-tenant control plane,
the white-label, the mobile app, the marketplace. Scale to 500 clients.
Different game.

You'll know which one you want by then.

## Things to NEVER build

Stuff that looks tempting but kills businesses like this:

- **Your own LLM** — Claude/GPT are cheap and getting better. Don't compete with the foundation models.
- **Your own voice infra** — Vapi/Retell are cheap and have a moat. Don't rebuild.
- **A general-purpose AI builder** — solving "any business can build their own AI" is a $0 business. Solving "auto detailers in Tennessee don't miss calls" is a $500K business.
- **Everything-platform sprawl** — adding marketing automation, CRM, payments, etc. eventually. You're a phone receptionist, that's it.

## Annual revenue projections

Conservative (10% monthly growth, 5% monthly churn):

| Month | Clients | MRR    | Annualized |
|-------|---------|--------|------------|
| 1     | 1       | $300   | $3.6K      |
| 3     | 3       | $900   | $10.8K     |
| 6     | 8       | $2.4K  | $28.8K     |
| 12    | 25      | $7.5K  | $90K       |
| 18    | 50      | $15K   | $180K      |
| 24    | 90      | $27K   | $324K      |

That's a real solo business by year 2 if you don't quit.
