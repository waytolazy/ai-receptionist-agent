# Architecture

How the pieces fit together end to end.

## The call flow

```
[Customer's phone]
       │
       │ dials the Vapi/Twilio number
       ▼
[Vapi assistant]
       │
       │ uses the system prompt + tools you configured
       │
       │ during the call, may call:
       │   ─► /api/book-appointment   (saves booking to Supabase)
       │
       │ on hangup, fires:
       │   ─► /api/call-summary       (saves log + emails owner)
       ▼
[Your Next.js app on Vercel]
       │
       │ writes to:
       ▼
[Supabase Postgres]
       │
       │ visible in:
       ▼
[/dashboard admin UI]
```

## What each piece does

| Layer        | What it is                                                 | Where it runs              |
|--------------|------------------------------------------------------------|----------------------------|
| **Vapi**     | Hosts the AI agent, transcribes voice, runs the LLM, calls tools | vapi.ai cloud              |
| **Twilio**   | Owns the actual phone number (or Vapi's number provider)   | twilio.com (or Vapi)       |
| **Next.js**  | Admin dashboard + API webhooks                             | Vercel                     |
| **Supabase** | Postgres database for businesses, services, FAQs, logs     | supabase.com               |
| **Resend**   | Sends call-summary emails to business owners (optional)    | resend.com                 |

## Code layout

```
src/
├── app/
│   ├── dashboard/                      # business list + add new
│   ├── business/[id]/                  # config editor for one business
│   └── api/
│       ├── business/                   # CRUD for businesses, services, faqs
│       │   └── [id]/
│       │       ├── config/             # the JSON the AI agent consumes
│       │       ├── services/
│       │       └── faqs/
│       ├── call-summary/               # Vapi/Retell end-of-call webhook
│       └── book-appointment/           # tool the AI calls mid-conversation
├── lib/
│   ├── supabase.ts                     # admin + anon clients
│   ├── email.ts                        # Resend wrapper
│   └── types.ts                        # shared TS types
supabase/
├── schema.sql                          # tables (run once)
└── seed.sql                            # example "Shine Auto Detailing"
```

## Data model (one business)

```
businesses (1)
   ├── services (many)
   ├── faqs (many)
   ├── call_logs (many)            ← written by /api/call-summary
   └── appointment_requests (many) ← written by /api/book-appointment
```

Every child row carries a `business_id` foreign key. When the AI agent
calls our API, it MUST pass `business_id` so we know which client the
call belongs to.

## Why this stack

- **Vapi** because it handles the hard voice + LLM + telephony orchestration. We just provide config and webhooks.
- **Next.js + Vercel** because the admin UI and the webhooks live in the same project — one deploy, no CORS games.
- **Supabase** because it's a real Postgres with a free tier and an admin UI built in. No need to build CRUD pages from scratch.
- **No auth in v1** because the agency operator (you) is the only user. Add Supabase Auth + RLS when you let clients log in themselves.

## What's NOT in this stack (intentionally)

- **No queue/cron** — call summaries are saved synchronously in the webhook handler. Fine until ~10 calls/sec.
- **No payment processing** — Stripe Payment Links handle subscriptions outside the app. See [10-pricing-and-sales.md](10-pricing-and-sales.md).
- **No real calendar integration** — `/api/book-appointment` just writes a `pending` row. Wire up Google Calendar or Calendly when a customer demands it.
- **No client login** — each client is a row in `businesses`; only you see the admin.
