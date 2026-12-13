-- Bookhub user-owned data tables.
-- Production deployments should apply the timestamped migrations in this directory.
-- This idempotent bootstrap mirrors 20261213_bookhub_backend_repair.sql for local setup.
-- Session tokens and IP addresses are server-only; do not expose user_sessions via the Data API.

create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  session_token text unique,
  device_label text,
  ip_address inet,
  cookie_consent jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz
);
create index if not exists idx_user_sessions_user on public.user_sessions(user_id);
create index if not exists idx_user_sessions_token on public.user_sessions(session_token);

create table if not exists public.user_cache (
  user_id uuid not null references auth.users(id) on delete cascade,
  cache_key text not null,
  cache_value jsonb not null,
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  primary key(user_id,cache_key)
);
create index if not exists idx_user_cache_expiry on public.user_cache(expires_at);

create table if not exists public.user_activity (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  activity_type text not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_user_activity_user on public.user_activity(user_id,created_at desc);
create index if not exists idx_user_activity_type on public.user_activity(activity_type);

create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  data_key text not null,
  data_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(user_id,data_key)
);

alter table public.user_sessions enable row level security;
alter table public.user_cache enable row level security;
alter table public.user_activity enable row level security;
alter table public.user_data enable row level security;

drop policy if exists "own sessions" on public.user_sessions;
create policy "own sessions" on public.user_sessions for all to authenticated
  using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists "own cache" on public.user_cache;
create policy "own cache" on public.user_cache for all to authenticated
  using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists "own activity" on public.user_activity;
create policy "own activity" on public.user_activity for select to authenticated
  using((select auth.uid())=user_id);
drop policy if exists "authenticated users append own activity" on public.user_activity;
create policy "authenticated users append own activity" on public.user_activity for insert to authenticated
  with check((select auth.uid())=user_id);
drop policy if exists "own data" on public.user_data;
create policy "own data" on public.user_data for all to authenticated
  using((select auth.uid())=user_id) with check((select auth.uid())=user_id);

revoke all on table public.user_sessions from public,anon,authenticated;
revoke all on table public.user_cache from public,anon,authenticated;
grant select,insert,update,delete on table public.user_cache to authenticated;
revoke all on table public.user_activity from public,anon,authenticated;
grant select,insert on table public.user_activity to authenticated;
revoke all on table public.user_data from public,anon,authenticated;
grant select,insert,update,delete on table public.user_data to authenticated;
grant usage,select on sequence public.user_activity_id_seq to authenticated;
