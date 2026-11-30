-- Run in Supabase SQL Editor. Only the server service role may access this table.
create table if not exists public.kv_store_0258b305 (key text primary key, value jsonb not null);
alter table public.kv_store_0258b305 enable row level security;
revoke all on public.kv_store_0258b305 from anon, authenticated;
grant all on public.kv_store_0258b305 to service_role;
