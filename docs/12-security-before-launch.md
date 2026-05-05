# Security checklist before a paying customer goes live

V1 has no auth and no webhook secrets. That's fine for testing and
demos. Before a real customer's data and reputation depend on this app,
do the following.

## Critical (do these first)

### 1. Webhook secret on `/api/call-summary` and `/api/book-appointment`

Without this, anyone who guesses the URL can fire fake call summaries
into your customer's email or fake bookings into their calendar.

**How:**

1. Add a `WEBHOOK_SECRET` env var (random 32-char string)
2. In Vapi, add a custom HTTP header to the assistant's Server URL:
   `X-Webhook-Secret: <your secret>`
3. Same header on the `book_appointment` tool's Server URL
4. In both route handlers, check the header before doing anything:

```ts
const secret = req.headers.get("x-webhook-secret");
if (secret !== process.env.WEBHOOK_SECRET) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
```

5. Redeploy. Test with curl (no header → should 401).

### 2. Password on the admin

Right now anyone with the URL can edit any business or read any call log.

Two options, easiest first:

**Option A — Vercel password protection ($20/mo)**
- Vercel → Project → Settings → Deployment Protection → Standard Protection → set password
- One password for the whole site, only YOU need it

**Option B — Basic auth middleware (free)**
- Add `src/middleware.ts` that checks for an `Authorization: Basic ...` header
- Set `BASIC_AUTH_PASSWORD` env var in Vercel
- Browser prompts you for a password when you load any page

Either is fine. Option A takes 30 sec, costs $20/mo.

### 3. Rate limit the public webhooks

Even with a secret, you don't want a leaked secret to mean unlimited
hits. Add a Vercel KV or Upstash rate limiter — 100 req/min per IP.

(Not strictly needed for first 1-3 customers. Add when you have 10+.)

## Important (do before 5 customers)

### 4. Supabase Row Level Security

When you add per-client logins (or even just before scaling to 10+
businesses), enable RLS:

```sql
alter table businesses enable row level security;
alter table services enable row level security;
alter table faqs enable row level security;
alter table call_logs enable row level security;
alter table appointment_requests enable row level security;
```

Then write policies like "users can only read businesses they own."
Without policies, RLS denies everything by default — your service-role
key still works (it bypasses RLS), but the publishable key won't,
preventing accidental data leaks if anyone hits Supabase from the
browser.

### 5. Stop logging full call transcripts to console / Vercel logs

Transcripts contain customer phone numbers and full conversations. They
shouldn't sit in Vercel's log retention. Either:

- Don't log them (remove `console.log` from the webhook handler)
- Or move logging to Sentry/Logtail with PII redaction

### 6. Email summaries from a verified domain

`SUMMARY_FROM_EMAIL` defaults to `receptionist@example.com` — emails
will land in spam. Verify a real domain in Resend (5-min DNS step) and
use `receptionist@yourdomain.com`.

### 7. Lock down the `service_role` key

It currently lives in:
- Your local `.env.local` (fine)
- Vercel env vars (fine)
- Anywhere else? Check `git log`. If you ever committed it, ROTATE it
  in Supabase Settings → API.

Never log this key. Never paste it into a screenshot.

## Nice to have (do before 25 customers)

### 8. Per-client API keys

If a client ever wants to integrate (e.g. pull their bookings into their
own CRM), give them a scoped API key — not the master key. Add a
`api_keys` table with `business_id` + `key_hash` + `scopes`.

### 9. Audit log

Track every config change. Useful when a client says "the AI started
quoting wrong prices last Tuesday" — you can see what changed and when.

```sql
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses(id),
  actor text, -- 'admin' for now, user_id later
  action text, -- 'update_business' | 'add_service' | etc.
  diff jsonb,
  created_at timestamptz default now()
);
```

### 10. Backups beyond Supabase's free 7-day window

Free tier auto-backs up daily, kept 7 days. For longer:

- Pro tier ($25/mo): 30-day backups + PITR
- Self-managed: nightly `pg_dump` to S3 via GitHub Actions

Important once you've got real customer data you can't reproduce.

## What you can SKIP for now

- **SOC 2 / HIPAA / GDPR compliance** — local service businesses don't ask
- **End-to-end encryption** — Supabase already encrypts at rest
- **DDOS protection** — Vercel + Cloudflare edge handles this for free
- **Pen testing** — way overkill until you're at 100+ clients

## Pre-launch checklist for first paying customer

- [ ] Webhook secret added + verified
- [ ] Admin password set
- [ ] Resend domain verified, summary emails landing in inbox not spam
- [ ] You've called the number 10x and nothing breaks
- [ ] Test booking shows up in `appointment_requests` correctly
- [ ] Test summary email arrives within 60 seconds of hangup
- [ ] You've confirmed pricing works in Stripe (do a $1 test charge)
- [ ] Cancel link / process documented for the customer
- [ ] You have the customer's text/email confirmation that they want to proceed

Then take their money.
