-- Bookhub production backend repair.
-- Additive only: preserves existing rows and objects. No tables are dropped.
-- Apply after 20261011_bookhub_preferences_and_indexes and 20261012_reader_author_audio_history.
-- Storage bucket provisioning is intentionally separate: Supabase Storage owns its schema,
-- and this project connector cannot create buckets or policies on storage.objects.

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
  primary key (user_id, cache_key)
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
create index if not exists idx_user_activity_user on public.user_activity(user_id, created_at desc);
create index if not exists idx_user_activity_type on public.user_activity(activity_type);

create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  data_key text not null,
  data_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, data_key)
);

alter table public.user_sessions enable row level security;
alter table public.user_cache enable row level security;
alter table public.user_activity enable row level security;
alter table public.user_data enable row level security;

drop policy if exists "own sessions" on public.user_sessions;
create policy "own sessions" on public.user_sessions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "own cache" on public.user_cache;
create policy "own cache" on public.user_cache for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "own activity" on public.user_activity;
create policy "own activity" on public.user_activity for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "authenticated users append own activity" on public.user_activity;
create policy "authenticated users append own activity" on public.user_activity for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "own data" on public.user_data;
create policy "own data" on public.user_data for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Session tokens and IP addresses are server-side only.
revoke all on table public.user_sessions from public, anon, authenticated;
revoke all on table public.user_cache from public, anon, authenticated;
grant select, insert, update, delete on table public.user_cache to authenticated;
revoke all on table public.user_activity from public, anon, authenticated;
grant select, insert on table public.user_activity to authenticated;
revoke all on table public.user_data from public, anon, authenticated;
grant select, insert, update, delete on table public.user_data to authenticated;
grant usage, select on sequence public.user_activity_id_seq to authenticated;

-- Private profile preferences are visible only to the profile owner.
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
revoke all on table public.profiles from public, anon;
grant select, insert, update on table public.profiles to authenticated;

-- Narrow community directory: only public identity fields, for signed-in users.
create or replace view public.community_profiles
with (security_invoker = false)
as select id, username, full_name, avatar_url from public.profiles;
revoke all on public.community_profiles from public, anon;
grant select on public.community_profiles to authenticated;

-- Catalogue tables are read-only to application API roles.
revoke all on table public.books, public.articles from public, anon, authenticated;
grant select on table public.books, public.articles to anon, authenticated;

-- Bookmarks are private and writable only by authenticated owners.
drop policy if exists "Users can create own bookmarks" on public.bookmarks;
create policy "Users can create own bookmarks" on public.bookmarks for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own bookmarks" on public.bookmarks;
create policy "Users can delete own bookmarks" on public.bookmarks for delete to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can view own bookmarks" on public.bookmarks;
create policy "Users can view own bookmarks" on public.bookmarks for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.bookmarks from public, anon;
grant select, insert, delete on table public.bookmarks to authenticated;

-- Participant-only messaging. Recipients may update only read_at.
drop policy if exists "Participants can read direct messages" on public.direct_messages;
create policy "Participants can read direct messages" on public.direct_messages for select to authenticated
  using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);
drop policy if exists "Senders can send direct messages" on public.direct_messages;
create policy "Senders can send direct messages" on public.direct_messages for insert to authenticated
  with check ((select auth.uid()) = sender_id and (select auth.uid()) <> recipient_id);
drop policy if exists "Recipients can mark messages read" on public.direct_messages;
create policy "Recipients can mark messages read" on public.direct_messages for update to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);
revoke all on table public.direct_messages from public, anon, authenticated;
grant select, insert on table public.direct_messages to authenticated;
grant update (read_at) on table public.direct_messages to authenticated;

-- Follow and reading-history access is scoped to the signed-in account.
drop policy if exists "Users can read follows involving themselves" on public.profile_follows;
create policy "Users can read follows involving themselves" on public.profile_follows for select to authenticated
  using ((select auth.uid()) = follower_id or (select auth.uid()) = followed_id);
drop policy if exists "Users can follow as themselves" on public.profile_follows;
create policy "Users can follow as themselves" on public.profile_follows for insert to authenticated
  with check ((select auth.uid()) = follower_id and (select auth.uid()) <> followed_id);
drop policy if exists "Users can unfollow as themselves" on public.profile_follows;
create policy "Users can unfollow as themselves" on public.profile_follows for delete to authenticated
  using ((select auth.uid()) = follower_id);
revoke all on table public.profile_follows from public, anon, authenticated;
grant select, insert, delete on table public.profile_follows to authenticated;

drop policy if exists "Users can manage their own reading history" on public.reading_history;
create policy "Users can manage their own reading history" on public.reading_history for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on table public.reading_history from public, anon, authenticated;
grant select, insert, update, delete on table public.reading_history to authenticated;

create index if not exists direct_messages_recipient_conversation_idx
  on public.direct_messages(recipient_id, sender_id, created_at desc);
create index if not exists profile_follows_follower_idx
  on public.profile_follows(follower_id, created_at desc);

-- Keep the event-trigger function available to PostgreSQL's event-trigger owner only.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- The malformed legacy public."E-book" table is retained and made inaccessible to API roles.
revoke all on table public."E-book" from public, anon, authenticated;
