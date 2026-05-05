-- ============================================================================
-- AI Receptionist - Supabase schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- ============================================================================

-- Required for gen_random_uuid()
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- businesses
-- One row per local business (client of the AI receptionist agency).
-- ----------------------------------------------------------------------------
create table if not exists businesses (
  id                       uuid primary key default gen_random_uuid(),
  name                     text not null,
  industry                 text,
  -- Twilio-compatible E.164 phone numbers (e.g. +14155552671).
  receptionist_phone       text,        -- The Twilio/Vapi number that rings the AI
  human_transfer_phone     text,        -- Forward to a real human when the AI hands off
  summary_email            text,        -- Where call summaries get emailed
  -- Business hours stored as JSON: { "mon": {"open":"08:00","close":"17:00"}, ... }
  business_hours           jsonb not null default '{}'::jsonb,
  booking_rules            text,        -- Free-text rules the AI must respect when booking
  calendar_link            text,        -- Calendly / Google Calendar booking URL
  ai_greeting              text,        -- First thing the AI says when the call connects
  ai_fallback_message      text,        -- What the AI says when it can't help
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- services
-- The menu of things the business offers (oil change, full detail, etc).
-- ----------------------------------------------------------------------------
create table if not exists services (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  name            text not null,
  description     text,
  price_cents     integer,           -- store money in cents to avoid float issues
  duration_minutes integer,
  created_at      timestamptz not null default now()
);
create index if not exists services_business_id_idx on services(business_id);

-- ----------------------------------------------------------------------------
-- faqs
-- Frequently asked questions the AI can answer directly.
-- ----------------------------------------------------------------------------
create table if not exists faqs (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references businesses(id) on delete cascade,
  question     text not null,
  answer       text not null,
  created_at   timestamptz not null default now()
);
create index if not exists faqs_business_id_idx on faqs(business_id);

-- ----------------------------------------------------------------------------
-- call_logs
-- Every call summary delivered via the Vapi/Retell webhook.
-- ----------------------------------------------------------------------------
create table if not exists call_logs (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  caller_phone    text,
  caller_name     text,
  duration_seconds integer,
  summary         text,
  transcript      text,
  -- Whatever Vapi/Retell sent us, kept verbatim for debugging.
  raw_payload     jsonb,
  call_started_at timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists call_logs_business_id_idx on call_logs(business_id);

-- ----------------------------------------------------------------------------
-- appointment_requests
-- Booking requests captured by the AI during a call.
-- ----------------------------------------------------------------------------
create table if not exists appointment_requests (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  customer_name  text not null,
  customer_phone text not null,
  service        text,
  appointment_date date,
  appointment_time time,
  notes          text,
  status         text not null default 'pending',  -- pending | confirmed | cancelled
  created_at     timestamptz not null default now()
);
create index if not exists appointment_requests_business_id_idx on appointment_requests(business_id);

-- ----------------------------------------------------------------------------
-- updated_at trigger for businesses
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_businesses_updated_at on businesses;
create trigger trg_businesses_updated_at
  before update on businesses
  for each row execute function set_updated_at();
