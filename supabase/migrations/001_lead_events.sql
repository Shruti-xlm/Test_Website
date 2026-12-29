-- Run in Supabase SQL Editor (or via Supabase CLI migrate).
-- Stores each wizard / lead progress POST from POST /api/lead.

create table if not exists public.lead_events (
  id uuid primary key default gen_random_uuid(),
  submitted_at timestamptz not null default now(),
  stage text not null check (stage in ('name', 'identity', 'preferences', 'complete')),
  name text,
  email text,
  company text,
  company_domain text,
  enrichment_source text,
  research_consent boolean,
  role text,
  interests jsonb,
  linkedin_url text
);

create index if not exists lead_events_email_idx on public.lead_events (lower(email));
create index if not exists lead_events_submitted_at_idx on public.lead_events (submitted_at desc);

comment on table public.lead_events is 'Append-only funnel events from the welcome wizard (server writes via service role).';

alter table public.lead_events enable row level security;

-- No policies for anon/authenticated: browser never talks to Supabase directly.
-- API routes use SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.