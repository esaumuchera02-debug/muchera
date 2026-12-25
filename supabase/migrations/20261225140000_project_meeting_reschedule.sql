-- Allow project members to atomically reschedule their own requested or confirmed meetings.

begin;

drop policy if exists "Clients cancel their pending meeting requests" on public.project_meetings;
drop policy if exists "Clients cancel their meeting requests" on public.project_meetings;
create policy "Clients cancel their meeting requests"
  on public.project_meetings for update to authenticated
  using (
    created_by = (select auth.uid())
    and status in ('requested', 'confirmed')
  )
  with check (
    created_by = (select auth.uid())
    and status = 'cancelled'
  );

create or replace function public.validate_project_meeting()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if char_length(btrim(new.title)) not between 3 and 140
     or char_length(new.agenda) > 3000
     or char_length(new.studio_note) > 2000
     or new.ends_at <= new.starts_at
     or new.ends_at > new.starts_at + interval '3 hours'
     or char_length(new.timezone) not between 1 and 80
     or (new.meeting_url is not null and char_length(new.meeting_url) > 2048) then
    raise exception 'Invalid meeting details';
  end if;

  if tg_op = 'INSERT' then
    if new.starts_at <= now() or new.status <> 'requested' or new.meeting_url is not null then
      raise exception 'New meetings must be future requests awaiting studio confirmation';
    end if;
  elsif not (select public.has_role((select auth.uid()), 'admin')) then
    if new.status <> 'cancelled'
       or old.status not in ('requested', 'confirmed')
       or new.title is distinct from old.title
       or new.agenda is distinct from old.agenda
       or new.meeting_type is distinct from old.meeting_type
       or new.meeting_channel is distinct from old.meeting_channel
       or new.starts_at is distinct from old.starts_at
       or new.ends_at is distinct from old.ends_at
       or new.timezone is distinct from old.timezone
       or new.meeting_url is distinct from old.meeting_url
       or new.studio_note is distinct from old.studio_note
       or new.created_by is distinct from old.created_by
       or new.project_id is distinct from old.project_id then
      raise exception 'Clients may only cancel their own requested or confirmed meetings';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.validate_project_meeting() from public, anon, authenticated;
drop trigger if exists validate_project_meeting on public.project_meetings;
create trigger validate_project_meeting
  before insert or update on public.project_meetings
  for each row execute function public.validate_project_meeting();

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
    starts_at, ends_at, timezone, status
  )
  values (
    v_old.project_id, v_actor, btrim(p_title), coalesce(p_agenda, ''),
    v_old.meeting_type, v_old.meeting_channel,
    p_starts_at, p_ends_at, coalesce(nullif(v_old.timezone, ''), 'Africa/Nairobi'), 'requested'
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
