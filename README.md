# AI Receptionist

A simple Next.js admin app for managing AI phone receptionist clients. Each
business has its own config that controls how the AI answers calls, books
appointments, transfers calls, and emails summaries.

## Tech stack

- Next.js 14 (App Router) + TypeScript
- Supabase (Postgres) for storage
- Tailwind CSS
- Resend for sending call-summary emails (swappable)
- Webhook routes compatible with Vapi and Retell
- Twilio-compatible phone number fields (E.164)

## Pages

| Route                | What it does                                          |
| -------------------- | ----------------------------------------------------- |
| `/dashboard`         | List all businesses; add a new one                    |
| `/business/[id]`     | Edit one business: hours, services, FAQs, AI prompts… |

## API routes

| Route                              | Method | Purpose                                                 |
| ---------------------------------- | ------ | ------------------------------------------------------- |
| `/api/business`                    | POST   | Create a business                                       |
| `/api/business/[id]`               | PUT    | Update a business                                       |
| `/api/business/[id]`               | DELETE | Delete a business                                       |
| `/api/business/[id]/config`        | GET    | Full config bundle (business + services + faqs) as JSON |
| `/api/business/[id]/services`      | POST   | Add a service                                           |
| `/api/business/[id]/services/[id]` | PUT/DELETE | Update / delete a service                           |
| `/api/business/[id]/faqs`          | POST   | Add an FAQ                                              |
| `/api/business/[id]/faqs/[id]`     | PUT/DELETE | Update / delete an FAQ                              |
| `/api/call-summary`                | POST   | Vapi/Retell webhook — saves call log + emails owner     |
| `/api/book-appointment`            | POST   | Save an appointment request                             |

## Setup

1. **Install deps**

   ```bash
   npm install
   ```

2. **Create a Supabase project** at https://supabase.com and grab the URL,
   anon key, and service-role key.

3. **Run the schema and seed**

   In the Supabase SQL editor, paste and run:

   - `supabase/schema.sql`
   - `supabase/seed.sql` (optional — creates the Shine Auto Detailing example)

4. **Environment variables**

   Copy `.env.local.example` to `.env.local` and fill in:

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   RESEND_API_KEY=...           # optional in dev
   SUMMARY_FROM_EMAIL=receptionist@yourdomain.com
   ```

5. **Run it**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 — you'll be redirected to `/dashboard`.

## Where to plug in your integrations

Search the codebase for `TODO(` to find every plug-in point. The big ones:

### Vapi

- Set the assistant's **Server URL** to `https://YOUR-DOMAIN/api/call-summary`
  and enable the `end-of-call-report` event.
- When creating a call, pass `metadata.business_id` so we know which business
  the call belongs to.
- Register `book_appointment` as a tool/function pointing at
  `https://YOUR-DOMAIN/api/book-appointment`.
- Pull the per-business prompt by fetching `/api/business/[id]/config` and
  templating the response into your assistant's `systemPrompt`.

See `src/app/api/call-summary/route.ts` for the exact payload shape we expect.

### Retell

- Set the agent's **webhook_url** to `https://YOUR-DOMAIN/api/call-summary`.
- Pass `metadata.business_id` when starting a call.
- Register `book_appointment` as a custom tool.

### Twilio

- Provision a phone number in Twilio and point it at your Vapi/Retell agent.
  Paste that E.164 number into the **Receptionist phone** field.
- The **Human transfer phone** field is the number Vapi/Retell will dial when
  the AI hands off to a human.

### Calendly / Google Calendar

- Today, `/api/book-appointment` just saves a row to `appointment_requests`
  with `status = 'pending'`. To actually create the event:
  - **Calendly**: paste your booking link into the Calendar link field; the
    AI can text/email it to the caller.
  - **Google Calendar**: in
    `src/app/api/book-appointment/route.ts`, after saving the row, call the
    Google Calendar API with a service account to insert an event.

## Database tables

- `businesses` — one row per AI receptionist client
- `services` — menu of offerings per business
- `faqs` — Q&A the AI can answer directly
- `call_logs` — call summaries delivered by the webhook
- `appointment_requests` — booking requests captured by the AI

See `supabase/schema.sql` for column-level comments.

## Notes

- **No auth in v1.** Anyone with the URL can edit any business. Add Supabase
  Auth + Row Level Security before going to production.
- The service-role key is used server-side only (in API routes and server
  components). It never touches the browser.
- The summary email uses Resend; if `RESEND_API_KEY` isn't set we just log
  to the console so local dev still works.
