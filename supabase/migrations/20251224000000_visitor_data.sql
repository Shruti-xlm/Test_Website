-- Visitor personalization & lead capture (server uses service role; enable RLS, no public policies).

create extension if not exists "pgcrypto";

create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  visitor_token text not null unique,
  email text unique,
  name text,
  company text,
  company_domain text,
  role text,
  interests text[] not null default '{}',
  enrichment_source text,
  person_title text,
  apollo_person_name text,
  linkedin_url text,
  research_consent boolean,
  latest_stage text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists visitors_email_idx on public.visitors (email) where email is not null;

create table if not exists public.lead_events (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid references public.visitors (id) on delete set null,
  visitor_token text,
  stage text not null,
  payload jsonb not null,
  submitted_at timestamptz not null default now()
);

create index if not exists lead_events_visitor_id_idx on public.lead_events (visitor_id);
create index if not exists lead_events_submitted_at_idx on public.lead_events (submitted_at desc);

create table if not exists public.company_research_snapshots (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid references public.visitors (id) on delete set null,
  visitor_token text,
  email text,
  company text not null,
  company_domain text,
  research jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists company_research_visitor_id_idx
  on public.company_research_snapshots (visitor_id);

create table if not exists public.personalized_pages (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid references public.visitors (id) on delete set null,
  visitor_token text,
  email text,
  profile jsonb not null,
  company_research jsonb,
  featured_products text[] not null default '{}',
  sections jsonb,
  created_at timestamptz not null default now()
);

create index if not exists personalized_pages_visitor_id_idx
  on public.personalized_pages (visitor_id);

alter table public.visitors enable row level security;
alter table public.lead_events enable row level security;
alter table public.company_research_snapshots enable row level security;
alter table public.personalized_pages enable row level security;

grant usage on schema public to service_role, postgres;
grant all on table public.visitors to service_role, postgres;
grant all on table public.lead_events to service_role, postgres;
grant all on table public.company_research_snapshots to service_role, postgres;
grant all on table public.personalized_pages to service_role, postgres;
grant usage, select on all sequences in schema public to service_role;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists visitors_set_updated_at on public.visitors;
create trigger visitors_set_updated_at
before update on public.visitors
for each row execute function public.set_updated_at();