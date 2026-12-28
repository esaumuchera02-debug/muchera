-- Tighten the server-enforced message edit window to strictly less than 13 minutes.
-- Message deletion intentionally retains its existing 15-minute window.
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
    and (p.user_id = auth.uid() or public.has_role(auth.uid(), 'admin'::app_role))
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

revoke all on function public.edit_project_message(uuid, text) from public, anon;
grant execute on function public.edit_project_message(uuid, text) to authenticated;

commit;
