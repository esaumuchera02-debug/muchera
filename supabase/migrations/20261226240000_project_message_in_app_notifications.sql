-- Add privacy-safe in-app notifications for new messages and file uploads.
-- Message bodies, quoted text, attachment names and storage URLs stay out of notifications.
begin;

create or replace function public.notify_project_message_activity()
returns trigger
language plpgsql
security definer
set search_path = public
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

  v_is_studio := public.has_role(new.sender_id, 'admin'::app_role);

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

drop trigger if exists project_message_in_app_notification on public.project_messages;
create trigger project_message_in_app_notification
after insert on public.project_messages
for each row
when (new.kind in ('text', 'file'))
execute function public.notify_project_message_activity();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

commit;
