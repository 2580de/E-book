-- Separate private onboarding preferences from the public identity directory.
-- Existing preference values are copied; the legacy columns are retained, not dropped.
create table if not exists public.profile_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  selected_categories text[] not null default '{}',
  selected_formats text[] not null default '{}',
  updated_at timestamptz not null default now()
);

insert into public.profile_preferences(user_id, selected_categories, selected_formats)
select id, coalesce(selected_categories, '{}'::text[]), coalesce(selected_formats, '{}'::text[])
from public.profiles
on conflict (user_id) do nothing;

alter table public.profile_preferences enable row level security;
drop policy if exists "Users manage own profile preferences" on public.profile_preferences;
create policy "Users manage own profile preferences" on public.profile_preferences
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke all on table public.profile_preferences from public, anon, authenticated;
grant select, insert, update, delete on table public.profile_preferences to authenticated;

-- Public profiles expose identity columns only; preference columns remain unavailable via the Data API.
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Public profile identity is viewable" on public.profiles;
create policy "Public profile identity is viewable" on public.profiles
for select to anon, authenticated using (true);

revoke all on table public.profiles from public, anon, authenticated;
grant select (id, username, full_name, avatar_url) on table public.profiles to anon, authenticated;
grant insert (id, full_name) on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- SECURITY INVOKER makes the view obey the caller's privileges and RLS.
create or replace view public.community_profiles
with (security_invoker = true)
as select id, username, full_name, avatar_url from public.profiles;
revoke all on public.community_profiles from public, anon;
grant select on public.community_profiles to authenticated;
