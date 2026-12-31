-- Keep the Connect voice-note MIME allowlist aligned across the
-- project_files constraint and the private Storage bucket.
begin;

alter table public.project_files
  drop constraint if exists project_files_mime;

alter table public.project_files
  add constraint project_files_mime check (mime_type in (
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
    'application/zip', 'video/mp4',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'
  ));

update storage.buckets
set allowed_mime_types = array(
  select distinct mime_type
  from unnest(
    coalesce(allowed_mime_types, '{}'::text[]) ||
    array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg']::text[]
  ) as mime_type
)
where id = 'project-workroom-files';

commit;
