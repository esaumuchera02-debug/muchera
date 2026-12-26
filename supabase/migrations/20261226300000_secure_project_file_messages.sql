-- Allow authenticated project members to create file/voice-note chat messages
-- without weakening the direct project_messages INSERT policy (text-only).
begin;

create or replace function public.send_project_file_message(
  p_project_id uuid,
  p_file_id uuid,
  p_body text
)
returns setof public.project_messages
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_file public.project_files%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if p_project_id is null or p_file_id is null
     or p_body is null or length(btrim(p_body)) < 1
     or length(btrim(p_body)) > 5000 then
    raise exception 'Invalid project attachment message.' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.client_projects p
    where p.id = p_project_id
      and (
        p.user_id = v_user_id
        or public.has_role(v_user_id, 'admin'::public.app_role)
      )
  ) then
    raise exception 'You do not have access to this project.' using errcode = '42501';
  end if;

  select *
    into v_file
  from public.project_files f
  where f.id = p_file_id
    and f.project_id = p_project_id
    and f.uploaded_by = v_user_id;

  if not found
     or v_file.storage_path is null
     or left(v_file.storage_path, length(p_project_id::text) + 1) <> p_project_id::text || '/' then
    raise exception 'The uploaded attachment could not be verified for this project.' using errcode = '42501';
  end if;

  return query
  insert into public.project_messages (
    project_id,
    sender_id,
    body,
    kind,
    metadata
  )
  values (
    p_project_id,
    v_user_id,
    btrim(p_body),
    'file',
    jsonb_build_object(
      'file_id', v_file.id,
      'file_name', v_file.file_name,
      'mime_type', v_file.mime_type,
      'size_bytes', v_file.size_bytes
    )
  )
  returning *;
end;
$$;

revoke all on function public.send_project_file_message(uuid, uuid, text) from public, anon;
grant execute on function public.send_project_file_message(uuid, uuid, text) to authenticated;

commit;
