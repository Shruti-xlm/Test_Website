-- Text assistant (/api/chat) messages — server writes via service role.

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid references public.visitors (id) on delete set null,
  visitor_token text,
  email text,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  profile_snapshot jsonb,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_visitor_id_idx on public.chat_messages (visitor_id);
create index if not exists chat_messages_created_at_idx on public.chat_messages (created_at desc);

alter table public.chat_messages enable row level security;