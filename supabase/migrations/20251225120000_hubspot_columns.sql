alter table public.visitors
  add column if not exists industry text,
  add column if not exists company_about text,
  add column if not exists crm_summary text,
  add column if not exists hubspot_metadata jsonb not null default '{}'::jsonb;
 
grant all on table public.visitors to service_role, postgres;