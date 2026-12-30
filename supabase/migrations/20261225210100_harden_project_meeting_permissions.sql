-- Separate client cancellation from studio meeting administration.
-- Clients may request and read meetings, but all meeting updates now use narrowly scoped RPCs.

begin;

create or replace function public.validate_project_meeting()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
declare
  v_is_admin boolean;
begin
  v_is_admin := coalesce(public.has_role(auth.uid(), 'admin'), false);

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
    if new.starts_at <= now()
       or new.status <> 'requested'
       or new.meeting_url is not null then
      raise exception 'New meetings must be future requests awaiting studio confirmation';
    end if;

    if not v_is_admin then
      -- IDs and timestamps are database-owned. meeting_provider is retained as
      -- the client's preferred platform; it is not a confirmed meeting provider.
      new.id := gen_random_uuid();
      new.created_at := now();
      new.studio_note := '';
    end if;
  else
    if new.id is distinct from old.id
       or new.created_at is distinct from old.created_at then
      raise exception 'Meeting ID and creation timestamp cannot be changed';
    end if;

    if not v_is_admin then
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
         or new.meeting_provider is distinct from old.meeting_provider
         or new.studio_note is distinct from old.studio_note
         or new.created_by is distinct from old.created_by
         or new.project_id is distinct from old.project_id then
        raise exception 'Clients may only cancel their own requested or confirmed meetings';
      end if;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$function$;

revoke all on function public.validate_project_meeting() from public, anon, authenticated;

create or replace function public.client_cancel_project_meeting(
  p_meeting_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_actor uuid := auth.uid();
  v_meeting public.project_meetings%rowtype;
begin
  if v_actor is null then
    raise exception 'Sign in to cancel this meeting';
  end if;

  select m.* into v_meeting
  from public.project_meetings m
  join public.client_projects p on p.id = m.project_id
  where m.id = p_meeting_id
    and p.user_id = v_actor
    and m.created_by = v_actor
  for update of m;

  if not found then
    raise exception 'Meeting not found or you do not have access';
  end if;

  if v_meeting.status not in ('requested', 'confirmed') then
    raise exception 'Only a requested or confirmed meeting can be cancelled';
  end if;

  update public.project_meetings
  set status = 'cancelled'
  where id = v_meeting.id;

  return v_meeting.id;
end;
$function$;

revoke all on function public.client_cancel_project_meeting(uuid) from public, anon, authenticated;
grant execute on function public.client_cancel_project_meeting(uuid) to authenticated;

create or replace function public.studio_update_project_meeting(
  p_meeting_id uuid,
  p_status text,
  p_meeting_url text default null,
  p_meeting_provider text default null,
  p_studio_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_actor uuid := auth.uid();
  v_meeting public.project_meetings%rowtype;
begin
  if v_actor is null or not coalesce(public.has_role(v_actor, 'admin'), false) then
    raise exception 'Only the Muchera studio can manage meeting arrangements';
  end if;

  if p_status not in ('confirmed', 'cancelled', 'completed') then
    raise exception 'Invalid studio meeting status';
  end if;

  if p_studio_note is not null and char_length(p_studio_note) > 2000 then
    raise exception 'Studio note is too long';
  end if;

  select m.* into v_meeting
  from public.project_meetings m
  where m.id = p_meeting_id
  for update;

  if not found then
    raise exception 'Meeting not found';
  end if;

  if (v_meeting.status = 'requested' and p_status not in ('confirmed', 'cancelled'))
     or (v_meeting.status = 'confirmed' and p_status not in ('cancelled', 'completed'))
     or v_meeting.status in ('cancelled', 'completed') then
    raise exception 'This meeting cannot transition to the requested status';
  end if;

  if p_status = 'confirmed' then
    if p_meeting_url is null
       or char_length(p_meeting_url) > 2048
       or p_meeting_url !~ '^https://[^/@[:space:]]+(/|$)'
       or p_meeting_provider is null
       or p_meeting_provider not in ('zoom', 'google_meet', 'microsoft_teams', 'custom') then
      raise exception 'A valid HTTPS meeting link and provider are required';
    end if;

    if p_meeting_provider = 'google_meet'
       and p_meeting_url !~* '^https://meet\.google\.com(/|$)' then
      raise exception 'Use a valid Google Meet URL';
    elsif p_meeting_provider = 'microsoft_teams'
       and p_meeting_url !~* '^https://([a-z0-9-]+\.)*teams\.microsoft\.com(/|$)|^https://teams\.live\.com(/|$)' then
      raise exception 'Use a valid Microsoft Teams URL';
    elsif p_meeting_provider = 'zoom'
       and p_meeting_url !~* '^https://([a-z0-9-]+\.)*zoom\.(us|com)(/|$)' then
      raise exception 'Use a valid Zoom URL';
    end if;
  end if;

  update public.project_meetings
  set status = p_status,
      meeting_url = case when p_status = 'confirmed' then p_meeting_url else meeting_url end,
      meeting_provider = case when p_status = 'confirmed' then p_meeting_provider else meeting_provider end,
      studio_note = coalesce(p_studio_note, studio_note)
  where id = v_meeting.id;

  return v_meeting.id;
end;
$function$;

revoke all on function public.studio_update_project_meeting(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.studio_update_project_meeting(uuid, text, text, text, text) to authenticated;

-- No direct UPDATE is needed by browser clients. All updates use the RPCs above.
revoke update on table public.project_meetings from authenticated;
revoke update (
  id, project_id, created_by, title, agenda, meeting_type, meeting_channel,
  starts_at, ends_at, timezone, status, meeting_url, meeting_provider,
  studio_note, created_at, updated_at
) on table public.project_meetings from authenticated;

-- Client INSERTs may provide only request details. The trigger owns IDs/timestamps,
-- the RLS policy requires status=requested and meeting_url IS NULL, and the trigger
-- clears studio_note for non-admin inserts. meeting_provider is a preference only.
revoke insert on table public.project_meetings from authenticated;
revoke insert (
  id, project_id, created_by, title, agenda, meeting_type, meeting_channel,
  starts_at, ends_at, timezone, status, meeting_url, meeting_provider,
  studio_note, created_at, updated_at
) on table public.project_meetings from authenticated;
grant insert (
  project_id, created_by, title, agenda, meeting_type, meeting_channel,
  starts_at, ends_at, timezone, meeting_provider, studio_note
) on table public.project_meetings to authenticated;

commit;
