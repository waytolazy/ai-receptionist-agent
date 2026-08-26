# 📞 AI Receptionist

**An AI phone receptionist platform for small service businesses** — it answers every call instantly, quotes services, answers FAQs, and captures booking requests while the owner is mid-job. Built as a multi-client admin app: one dashboard, one row per client business, each with its own config driving how the AI behaves on their line.

> **Live demo:** call the Shine Auto Detailing assistant at **+1 (984) 229-1169** and ask about a full detail.

---

## ✨ What it does

| | |
|---|---|
| 🤖 **Answers every call** | Vapi-powered voice assistant with a per-business prompt: greeting, services, prices, hours, FAQs |
| 📅 **Smart booking intake** | Checks business hours **and** existing bookings (with the job's real duration + a 30-min buffer) before telling a caller a slot looks open — and flags anything suspicious for human review |
| 🗂️ **Never loses a lead** | Every booking request is saved, even bad-time ones — flagged `[OUTSIDE BUSINESS HOURS]` or `[POSSIBLE DOUBLE-BOOK]` instead of dropped |
| ✅ **Human stays in control** | Requests land as *pending* in the dashboard with Confirm / Cancel buttons — nothing is auto-committed to a calendar |
| 📧 **Call summaries by email** | End-of-call webhook logs the call and emails the owner a summary (Resend) |
| 🔐 **Locked down** | Basic-auth on the whole admin, shared-secret auth on both webhooks, fail-closed in production |

## 🧭 How a call flows

```mermaid
flowchart LR
    A[📱 Caller] --> B[Vapi assistant<br/>per-business prompt]
    B -->|book_appointment tool| C["/api/book-appointment"<br/>hours + conflict check]
    B -->|end-of-call-report| D["/api/call-summary"]
    C --> E[(Supabase)]
    D --> E
    D --> F[📧 Owner email<br/>via Resend]
    E --> G[🖥️ Admin dashboard<br/>confirm / cancel]
```

## 🛠️ Tech stack

- **Next.js 14** (App Router) + **TypeScript**
- **Supabase** (Postgres) for storage — service-role key server-side only
- **Tailwind CSS**
- **Resend** for call-summary emails (swappable; no-ops gracefully in dev)
- Webhooks compatible with **Vapi** and **Retell**
- Twilio-compatible phone fields (E.164)

## 🗺️ Pages & API

| Route | What it does |
|---|---|
| `/dashboard` | List all client businesses; add a new one |
| `/business/[id]` | Edit one business: hours, services, FAQs, AI prompts, **appointment requests** |

| API route | Method | Purpose |
|---|---|---|
| `/api/business` | GET / POST | List / create businesses |
| `/api/business/[id]` | GET / PUT / DELETE | Read / update / delete a business |
| `/api/business/[id]/config` | GET | Full config bundle (business + services + FAQs) — feed this to the assistant |
| `/api/business/[id]/services` `…/[serviceId]` | POST / PUT / DELETE | Manage services |
| `/api/business/[id]/faqs` `…/[faqId]` | POST / PUT / DELETE | Manage FAQs |
| `/api/business/[id]/appointments/[appointmentId]` | PUT | Confirm / cancel / reset a booking request (dashboard only) |
| `/api/call-summary` | POST | 🔓* Vapi/Retell webhook — saves the call log + emails the owner |
| `/api/book-appointment` | POST | 🔓* AI booking tool — availability check + save request |

\* *Public past basic-auth, but protected by `WEBHOOK_SECRET` — see [Security](#-security).*

## 🚀 Setup

**1. Install**

```bash
npm install
```

**2. Supabase** — create a project at [supabase.com](https://supabase.com), then in the SQL editor run:

- `supabase/schema.sql`
- `supabase/seed.sql` *(optional — creates the Shine Auto Detailing example)*

**3. Environment variables** — copy `.env.local.example` → `.env.local` (and mirror in Vercel → Settings → Environment Variables):

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...        # server-side only, never shipped to the browser

# Security (required in production — the app fails closed without them)
BASIC_AUTH_USER=admin
BASIC_AUTH_PASSWORD=...              # long random string; gates the whole admin
WEBHOOK_SECRET=...                   # 32+ random chars; gates both webhooks

# Email (optional in dev — logs to console if unset)
RESEND_API_KEY=...
SUMMARY_FROM_EMAIL=receptionist@yourdomain.com
```

**4. Run**

```bash
npm run dev
```

Open http://localhost:3000 → redirects to `/dashboard`.

## 🔐 Security

- **Admin:** `src/middleware.ts` basic-auths every page and API route. If `BASIC_AUTH_PASSWORD` is unset in production, everything 401s — a forgotten env var can never expose the admin.
- **Webhooks:** `/api/call-summary` and `/api/book-appointment` skip basic-auth (Vapi calls them) but require a matching `X-Webhook-Secret` **or** `x-vapi-secret` header (`src/lib/webhook-auth.ts`).
- **Writes:** every PUT goes through a field whitelist; child records are always scoped by `business_id`; the service-role key never leaves the server.

## 🔌 Wiring up integrations

Search the codebase for `TODO(` to find every plug-in point. The big ones:

### Vapi

1. Assistant **Server URL** → `https://YOUR-DOMAIN/api/call-summary?business_id=<uuid>`, with the `end-of-call-report` event enabled and the secret header set.
2. Register **`book_appointment`** as a tool pointing at `https://YOUR-DOMAIN/api/book-appointment?business_id=<uuid>` (same secret header). The tool response tells the model honestly whether the time looks open, conflicts, or is outside hours — it relays that to the caller.
3. Build the system prompt from `GET /api/business/[id]/config` (services, prices, hours, FAQs).

### Retell

Same endpoints — set the agent's `webhook_url` to `/api/call-summary`, pass `metadata.business_id`, register `book_appointment` as a custom tool. Both payload shapes are normalized in `src/app/api/call-summary/route.ts`.

### Twilio

Provision a number, point it at your Vapi/Retell agent, and paste the E.164 number into **Receptionist phone**. **Human transfer phone** is what the AI dials when it hands off to a person.

### Calendars

Booking requests stay in `appointment_requests` for human confirmation by design. To go further: paste a **Calendly** link into the Calendar link field (the AI can text it to callers), or call the **Google Calendar** API after the insert in `src/app/api/book-appointment/route.ts`.

## 🗃️ Database

| Table | Holds |
|---|---|
| `businesses` | One row per client — hours, phones, prompts, booking rules |
| `services` | Menu of offerings (prices in cents, durations in minutes) |
| `faqs` | Q&A the AI answers directly |
| `call_logs` | Every call summary from the webhook (raw payload kept for debugging) |
| `appointment_requests` | Bookings captured by the AI — `pending` / `confirmed` / `cancelled` |

Column-level comments live in `supabase/schema.sql`.

## 📝 Notes

- The booking availability check is deliberately **best-effort**: if the check itself errors, the request still saves and the caller still gets a friendly answer — a lead is never lost to a bug.
- A whole job must fit inside business hours: a 4-hour Full Detail can't start an hour before close.
- Deploys go through the Git-connected Vercel project — pushes to `main` auto-deploy.
