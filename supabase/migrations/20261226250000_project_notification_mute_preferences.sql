-- Respect per-project in-app alert mute preferences without hiding chat activity.
begin;

create or replace function public.create_user_notification(
  p_user_id uuid,
  p_title text,
  p_message text,
  p_href text,
  p_entity_type text default null,
  p_entity_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project_id uuid;
begin
  if p_user_id is null or length(trim(coalesce(p_title,''))) = 0 then
    return;
  end if;

  if p_entity_type = 'project' then
    v_project_id := p_entity_id;
  elsif p_entity_type = 'message' then
    select project_id into v_project_id from public.project_messages where id = p_entity_id;
  elsif p_entity_type = 'meeting' then
    select project_id into v_project_id from public.project_meetings where id = p_entity_id;
  elsif p_entity_type = 'milestone' then
    select project_id into v_project_id from public.project_milestones where id = p_entity_id;
  elsif p_entity_type = 'quote' then
    select project_id into v_project_id from public.project_quotes where id = p_entity_id;
  elsif p_entity_type = 'payment' then
    select project_id into v_project_id from public.project_payments where id = p_entity_id;
  elsif p_entity_type = 'artwork' then
    select project_id into v_project_id from public.project_artwork_reviews where id = p_entity_id;
  elsif p_entity_type = 'review' then
    select project_id into v_project_id from public.project_reviews where id = p_entity_id;
  end if;

  if v_project_id is not null and exists (
    select 1 from public.project_inbox_preferences preference
    where preference.user_id = p_user_id
      and preference.project_id = v_project_id
      and preference.is_muted
  ) then
    return;
  end if;

  insert into public.notifications(recipient_user_id,title,message,href,entity_type,entity_id)
  values (
    p_user_id,
    left(p_title,120),
    left(coalesce(p_message,''),500),
    coalesce(p_href,'/projects'),
    p_entity_type,
    p_entity_id
  );
end;
$$;

revoke all on function public.create_user_notification(uuid,text,text,text,text,uuid) from public, anon, authenticated;

commit;
