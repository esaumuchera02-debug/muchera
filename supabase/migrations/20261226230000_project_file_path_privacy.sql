-- Keep private object keys out of project chat metadata.
-- File access is mediated by the authenticated signed-URL server function.
begin;

update public.project_messages
set metadata = metadata - 'storage_path'
where kind = 'file'
  and metadata ? 'storage_path';

create or replace function public.append_project_file_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.project_messages(project_id, sender_id, body, kind, metadata)
  values (
    new.project_id,
    new.uploaded_by,
    'Shared a file: ' || new.file_name,
    'file',
    jsonb_build_object(
      'file_id', new.id,
      'file_name', new.file_name,
      'mime_type', new.mime_type,
      'size_bytes', new.size_bytes
    )
  );
  return new;
end;
$$;

revoke all on function public.append_project_file_message() from public, anon, authenticated;

commit;
