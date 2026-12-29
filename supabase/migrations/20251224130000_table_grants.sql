-- Fix "permission denied for table …" when the API key connects as service_role.
-- Run once in Supabase SQL Editor if inserts fail after creating tables manually.

grant usage on schema public to postgres, anon, authenticated, service_role;

grant all on table public.visitors to service_role;
grant all on table public.lead_events to service_role;
grant all on table public.company_research_snapshots to service_role;
grant all on table public.personalized_pages to service_role;

grant all on table public.visitors to postgres;
grant all on table public.lead_events to postgres;
grant all on table public.company_research_snapshots to postgres;
grant all on table public.personalized_pages to postgres;

-- chat_messages (skip if table not created yet)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'chat_messages'
  ) then
    execute 'grant all on table public.chat_messages to service_role';
    execute 'grant all on table public.chat_messages to postgres';
  end if;
end $$;

grant usage, select on all sequences in schema public to service_role;