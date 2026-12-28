create table public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index agent_messages_user_created_idx on public.agent_messages (user_id, created_at);

grant select, insert, delete on public.agent_messages to authenticated;
grant all on public.agent_messages to service_role;

alter table public.agent_messages enable row level security;

create policy "Owners read their own agent conversation"
on public.agent_messages for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Owners add their own agent messages"
on public.agent_messages for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Owners clear their own agent conversation"
on public.agent_messages for delete to authenticated
using ((select auth.uid()) = user_id);