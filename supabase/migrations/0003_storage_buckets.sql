-- ==============================================================================
-- Migration 0003: Supabase Storage Buckets & Access Policies
-- ==============================================================================

-- Public bucket for service listing photos and business logos/covers
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-media',
  'listing-media',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Private bucket for provider business registration & tourism license documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-docs',
  'verification-docs',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- Storage RLS for listing-media (folder convention: {user_id}/{filename})
create policy "Public can view listing media"
  on storage.objects for select
  using (bucket_id = 'listing-media');

create policy "Authenticated users upload listing media to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own listing media or admins delete any"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-media'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- Storage RLS for verification-docs (private: owner + admins only)
create policy "Owners and admins view verification docs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy "Providers upload verification docs to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners and admins delete verification docs"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
