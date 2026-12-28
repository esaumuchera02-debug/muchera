-- Private, request-specific fulfilment documents for Privacy Centre access requests.
alter table public.privacy_data_requests
  add column if not exists response_file_path text,
  add column if not exists response_file_name text,
  add column if not exists response_uploaded_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('privacy-request-responses', 'privacy-request-responses', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];

drop policy if exists "Studio admins upload privacy response documents" on storage.objects;
create policy "Studio admins upload privacy response documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'privacy-request-responses'
  and (storage.foldername(name))[1] = 'requests'
  and public.has_role(auth.uid(), 'admin')
);

drop policy if exists "Studio admins read privacy response documents" on storage.objects;
create policy "Studio admins read privacy response documents"
on storage.objects for select to authenticated
using (bucket_id = 'privacy-request-responses' and public.has_role(auth.uid(), 'admin'));

drop policy if exists "Studio admins delete privacy response documents" on storage.objects;
create policy "Studio admins delete privacy response documents"
on storage.objects for delete to authenticated
using (bucket_id = 'privacy-request-responses' and public.has_role(auth.uid(), 'admin'));

comment on column public.privacy_data_requests.response_file_path is
  'Private storage object path for the approved client-facing response PDF; signed URLs are issued only after verified ownership checks.';
