-- Qualify app_role references in SECURITY DEFINER message functions that use an empty search_path.
-- Preserve the existing message rules, audit behavior, and privacy-safe notification payloads.
begin;

create or replace function public.edit_project_message(p_message_id uuid,p_body text)
returns public.project_messages
language plpgsql
security definer
set search_path=''
as $$
declare
  v_message public.project_messages;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_body is null or length(btrim(p_body)) < 1 or length(btrim(p_body)) > 5000 then
    raise exception 'Message must contain 1–5,000 characters';
  end if;

  select m.* into v_message
  from public.project_messages m
  join public.client_projects p on p.id = m.project_id
  where m.id = p_message_id
    and m.sender_id = auth.uid()
    and m.kind = 'text'
    and m.deleted_at is null
    and m.created_at <= now()
    and m.created_at > now() - interval '13 minutes'
    and (p.user_id = auth.uid() or public.has_role(auth.uid(), 'admin'::public.app_role))
  for update of m;

  if not found then
    raise exception 'Message cannot be edited: the 13-minute window may have expired or the message is not yours';
  end if;

  insert into public.project_message_audit(project_id, message_id, actor_id, action, previous_body)
  values (v_message.project_id, v_message.id, auth.uid(), 'edited', v_message.body);

  update public.project_messages
  set body = btrim(p_body), edited_at = now()
  where id = p_message_id
  returning * into v_message;

  return v_message;
end;
$$;

create or replace function public.delete_project_message(p_message_id uuid)
returns public.project_messages
language plpgsql
security definer
set search_path=''
as $$
declare
  v_message public.project_messages;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;

  select m.* into v_message
  from public.project_messages m
  join public.client_projects p on p.id = m.project_id
  where m.id = p_message_id
    and m.sender_id = auth.uid()
    and m.kind = 'text'
    and m.deleted_at is null
    and m.created_at <= now()
    and m.created_at > now() - interval '15 minutes'
    and (p.user_id = auth.uid() or public.has_role(auth.uid(), 'admin'::public.app_role))
  for update of m;

  if not found then
    raise exception 'Message cannot be deleted: it may be too old or not yours';
  end if;

  insert into public.project_message_audit(project_id, message_id, actor_id, action, previous_body)
  values (v_message.project_id, v_message.id, auth.uid(), 'deleted', v_message.body);

  update public.project_messages
  set body = 'This message was deleted.',
      deleted_at = now(),
      deleted_by = auth.uid(),
      metadata = '{}'::jsonb
  where id = p_message_id
  returning * into v_message;

  delete from public.project_message_reactions where message_id = p_message_id;
  delete from public.project_message_pins where message_id = p_message_id;

  return v_message;
end;
$$;

revoke all on function public.edit_project_message(uuid, text) from public, anon;
revoke all on function public.delete_project_message(uuid) from public, anon;
grant execute on function public.edit_project_message(uuid, text) to authenticated;
grant execute on function public.delete_project_message(uuid) to authenticated;

-- The trigger previously used search_path=public. Make its dependencies explicit as well.
create or replace function public.notify_project_message_activity()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
  v_project public.client_projects%rowtype;
  v_is_studio boolean;
  v_title text;
  v_message text;
begin
  if new.kind not in ('text', 'file') then
    return new;
  end if;

  select * into v_project
  from public.client_projects
  where id = new.project_id;

  if not found or v_project.user_id is null then
    return new;
  end if;

  v_is_studio := public.has_role(new.sender_id, 'admin'::public.app_role);

  if new.kind = 'file' then
    v_title := case when v_is_studio then 'A new file was shared by Muchera' else 'A new client file was shared' end;
    v_message := 'Open Muchera Connect to view the file in your private project workspace.';
  else
    v_title := case when v_is_studio then 'A new message from Muchera' else 'A new client message' end;
    v_message := 'Open Muchera Connect to read the latest project message.';
  end if;

  if v_is_studio then
    perform public.create_user_notification(
      v_project.user_id,
      v_title,
      v_message,
      '/projects/' || v_project.id::text,
      'message',
      new.id
    );
  else
    perform public.create_user_notification(
      admin.user_id,
      v_title,
      v_message,
      '/admin?tab=messages',
      'message',
      new.id
    )
    from public.user_roles admin
    where admin.role = 'admin'
      and admin.user_id <> new.sender_id;
  end if;

  return new;
end;
$$;

revoke all on function public.notify_project_message_activity() from public, anon, authenticated;

commit;
