# Database

Supabase Postgres. Five tables. Schema lives in `supabase/schema.sql`.

## Tables

### `businesses` — one row per client

| Column                  | Type        | Notes                                          |
|-------------------------|-------------|------------------------------------------------|
| id                      | uuid        | PK, auto-generated                             |
| name                    | text        | required                                       |
| industry                | text        |                                                |
| receptionist_phone      | text        | Twilio/Vapi number (E.164)                     |
| human_transfer_phone    | text        | Forward-to-human number (E.164)                |
| summary_email           | text        | Where call summaries get emailed               |
| business_hours          | jsonb       | `{ "mon": {"open":"08:00","close":"17:00"} }`  |
| booking_rules           | text        | Free-text rules for the AI                     |
| calendar_link           | text        | Calendly / Google Calendar URL                 |
| ai_greeting             | text        | First thing the AI says                        |
| ai_fallback_message     | text        | When the AI can't help                         |
| created_at, updated_at  | timestamptz |                                                |

### `services` — menu of offerings

| Column           | Type    | Notes                                   |
|------------------|---------|-----------------------------------------|
| id               | uuid    | PK                                      |
| business_id      | uuid    | FK → businesses, ON DELETE CASCADE      |
| name             | text    | required                                |
| description      | text    |                                         |
| price_cents      | integer | money in CENTS (no floats)              |
| duration_minutes | integer |                                         |

### `faqs`

| Column      | Type | Notes                              |
|-------------|------|------------------------------------|
| id          | uuid | PK                                 |
| business_id | uuid | FK → businesses, CASCADE delete    |
| question    | text | required                           |
| answer      | text | required                           |

### `call_logs` — written by `/api/call-summary`

| Column           | Type        | Notes                                    |
|------------------|-------------|------------------------------------------|
| id               | uuid        | PK                                       |
| business_id      | uuid        | FK → businesses                          |
| caller_phone     | text        |                                          |
| caller_name      | text        |                                          |
| duration_seconds | integer     |                                          |
| summary          | text        |                                          |
| transcript       | text        |                                          |
| raw_payload      | jsonb       | Whatever Vapi/Retell sent us             |
| call_started_at  | timestamptz |                                          |
| created_at       | timestamptz |                                          |

### `appointment_requests` — written by `/api/book-appointment`

| Column            | Type        | Notes                                    |
|-------------------|-------------|------------------------------------------|
| id                | uuid        | PK                                       |
| business_id       | uuid        | FK → businesses                          |
| customer_name     | text        | required                                 |
| customer_phone    | text        | required                                 |
| service           | text        |                                          |
| appointment_date  | date        |                                          |
| appointment_time  | time        |                                          |
| notes             | text        |                                          |
| status            | text        | `pending` / `confirmed` / `cancelled`    |
| created_at        | timestamptz |                                          |

## Useful queries

Open Supabase → SQL Editor → paste, run.

### Calls per business this week

```sql
select b.name, count(*) as calls
from call_logs c
join businesses b on b.id = c.business_id
where c.created_at > now() - interval '7 days'
group by b.name
order by calls desc;
```

### Bookings per business this month

```sql
select b.name, count(*) as bookings
from appointment_requests a
join businesses b on b.id = a.business_id
where a.created_at > date_trunc('month', now())
group by b.name
order by bookings desc;
```

### Conversion: bookings / calls per business

```sql
with calls as (
  select business_id, count(*) as n_calls
  from call_logs
  where created_at > now() - interval '30 days'
  group by business_id
),
bookings as (
  select business_id, count(*) as n_bookings
  from appointment_requests
  where created_at > now() - interval '30 days'
  group by business_id
)
select b.name,
       coalesce(c.n_calls, 0) as calls,
       coalesce(bk.n_bookings, 0) as bookings,
       round(100.0 * coalesce(bk.n_bookings, 0) / nullif(c.n_calls, 0), 1) as pct
from businesses b
left join calls c on c.business_id = b.id
left join bookings bk on bk.business_id = b.id
order by calls desc;
```

This is your "is the AI actually working" dashboard. Show it to clients
on month 2 to justify retention.

### Pending bookings to confirm

```sql
select a.created_at, b.name as business, a.customer_name, a.customer_phone,
       a.service, a.appointment_date, a.appointment_time, a.notes
from appointment_requests a
join businesses b on b.id = a.business_id
where a.status = 'pending'
order by a.created_at desc;
```

## Adding a column

1. Edit `supabase/schema.sql` — add the column to the `create table`
2. In Supabase SQL editor, run a manual `alter table` for the existing DB:
   ```sql
   alter table businesses add column new_field text;
   ```
3. Update `src/lib/types.ts` to add the new field
4. Update `src/app/api/business/[id]/route.ts` `EDITABLE_FIELDS` whitelist
5. Update `src/app/business/[id]/BusinessEditor.tsx` to render the field

## Backups

Supabase auto-backups daily on the free tier (kept 7 days). For more,
upgrade to Pro or set up a nightly `pg_dump` cron.

## Row-level security (you don't have it yet)

V1 has no auth, so RLS is disabled. When you add Supabase Auth + per-user
access, you'll need RLS policies like:

```sql
alter table businesses enable row level security;

create policy "users can read their own businesses"
  on businesses for select
  using (auth.uid() = owner_id);
```

See [12-security-before-launch.md](12-security-before-launch.md).
