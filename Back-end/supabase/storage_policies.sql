-- Policies for the private Bookhub Storage bucket.
-- First create a PRIVATE bucket named "bookhub-uploads" in Supabase Storage.
-- Bucket settings: 50 MiB max; MIME types must match storage-upload/index.ts.
-- Apply these policies through Storage > Policies (or as the table owner).
-- Every object path must start with the authenticated user's UUID.

drop policy if exists "Bookhub users upload to own folder" on storage.objects;
create policy "Bookhub users upload to own folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'bookhub-uploads'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Bookhub users read own uploads" on storage.objects;
create policy "Bookhub users read own uploads" on storage.objects
for select to authenticated
using (
  bucket_id = 'bookhub-uploads'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Bookhub users update own uploads" on storage.objects;
create policy "Bookhub users update own uploads" on storage.objects
for update to authenticated
using (
  bucket_id = 'bookhub-uploads'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'bookhub-uploads'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Bookhub users delete own uploads" on storage.objects;
create policy "Bookhub users delete own uploads" on storage.objects
for delete to authenticated
using (
  bucket_id = 'bookhub-uploads'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
