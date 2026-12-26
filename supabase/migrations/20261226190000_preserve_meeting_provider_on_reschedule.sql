-- Preserve the selected video platform when a meeting is rescheduled.
begin;

create or replace function public.reschedule_project_meeting(
  p_meeting_id uuid,
  p_title text,
  p_agenda text,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old public.project_meetings;
  v_new_id uuid;
begin
  if v_actor is null then
    raise exception 'Sign in to reschedule this meeting';
  end if;

  select m.* into v_old
    from public.project_meetings m
    join public.client_projects p on p.id = m.project_id
    where m.id = p_meeting_id
      and (p.user_id = v_actor or public.has_role(v_actor, 'admin'))
    for update of m;

  if not found then
    raise exception 'Meeting not found or you do not have access';
  end if;
  if v_old.status not in ('requested', 'confirmed') then
    raise exception 'Only a requested or confirmed meeting can be rescheduled';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 3 and 140
     or char_length(coalesce(p_agenda, '')) > 3000
     or p_starts_at <= now()
     or p_ends_at <= p_starts_at
     or p_ends_at > p_starts_at + interval '3 hours' then
    raise exception 'Choose a valid future meeting time of up to three hours';
  end if;

  insert into public.project_meetings(
    project_id, created_by, title, agenda, meeting_type, meeting_channel,
    starts_at, ends_at, timezone, status, meeting_provider
  )
  values (
    v_old.project_id, v_actor, btrim(p_title), coalesce(p_agenda, ''),
    v_old.meeting_type, v_old.meeting_channel,
    p_starts_at, p_ends_at, coalesce(nullif(v_old.timezone, ''), 'Africa/Nairobi'),
    'requested', v_old.meeting_provider
  )
  returning id into v_new_id;

  update public.project_meetings
    set status = 'cancelled', updated_at = now()
    where id = v_old.id;

  return v_new_id;
end;
$$;

revoke all on function public.reschedule_project_meeting(uuid, text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.reschedule_project_meeting(uuid, text, text, timestamptz, timestamptz) to authenticated;

commit;
