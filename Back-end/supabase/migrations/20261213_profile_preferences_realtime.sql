-- Enable the legacy frontend's profile-preference subscription.
-- Additive publication change; existing publication members are retained.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'profile_preferences'
  ) then
    alter publication supabase_realtime add table public.profile_preferences;
  end if;
end
$$;
