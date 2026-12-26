-- Let both participants in a project load private workroom attachments.
-- This is required for the receiver to resolve project_files metadata and
-- request a signed URL from the private project-workroom-files bucket.

begin;

alter table public.project_files enable row level security;

drop policy if exists "Project members read workroom files" on public.project_files;
create policy "Project members read workroom files"
  on public.project_files
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.client_projects p
      where p.id = project_files.project_id
        and (
          p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::public.app_role)
        )
    )
  );

drop policy if exists "Project members read workroom storage" on storage.objects;
create policy "Project members read workroom storage"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'project-workroom-files'
    and exists (
      select 1
      from public.client_projects p
      where p.id::text = split_part(storage.objects.name, '/', 1)
        and (
          p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::public.app_role)
        )
    )
  );

commit;
