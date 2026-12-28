-- Privacy Centre workflow: add portability, admin-only processing and append-only event history.
alter table public.privacy_data_requests
  drop constraint if exists privacy_data_requests_request_type_check;

alter table public.privacy_data_requests
  add constraint privacy_data_requests_request_type_check
  check (request_type in ('access','correction','deletion','objection','restriction','withdrawal','portability','other'));

create table if not exists public.privacy_data_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.privacy_data_requests(id) on delete restrict,
  event_type text not null check (event_type in ('request_received','status_changed','identity_status_changed','decision_note_updated')),
  old_status text,
  new_status text,
  old_identity_status text,
  new_identity_status text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists privacy_data_request_events_request_created_idx
  on public.privacy_data_request_events (request_id, created_at desc);

alter table public.privacy_data_request_events enable row level security;
revoke all on public.privacy_data_request_events from anon, authenticated;
grant select on public.privacy_data_request_events to authenticated;

drop policy if exists "Studio admins read privacy request events" on public.privacy_data_request_events;
create policy "Studio admins read privacy request events"
  on public.privacy_data_request_events for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

grant select, update on public.privacy_data_requests to authenticated;

drop policy if exists "Studio admins read privacy requests" on public.privacy_data_requests;
create policy "Studio admins read privacy requests"
  on public.privacy_data_requests for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Studio admins update privacy requests" on public.privacy_data_requests;
create policy "Studio admins update privacy requests"
  on public.privacy_data_requests for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.log_privacy_data_request_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.privacy_data_request_events
      (request_id, event_type, new_status, new_identity_status, actor_id)
    values
      (new.id, 'request_received', new.status, new.identity_status, auth.uid());
    return new;
  end if;

  if old.status is distinct from new.status then
    insert into public.privacy_data_request_events
      (request_id, event_type, old_status, new_status, actor_id)
    values (new.id, 'status_changed', old.status, new.status, auth.uid());
  end if;

  if old.identity_status is distinct from new.identity_status then
    insert into public.privacy_data_request_events
      (request_id, event_type, old_identity_status, new_identity_status, actor_id)
    values (new.id, 'identity_status_changed', old.identity_status, new.identity_status, auth.uid());
  end if;

  if old.decision_notes is distinct from new.decision_notes
     and old.status is not distinct from new.status
     and old.identity_status is not distinct from new.identity_status then
    insert into public.privacy_data_request_events
      (request_id, event_type, actor_id)
    values (new.id, 'decision_note_updated', auth.uid());
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists privacy_data_request_event_log on public.privacy_data_requests;
create trigger privacy_data_request_event_log
  after insert or update on public.privacy_data_requests
  for each row execute function public.log_privacy_data_request_event();

-- Events are append-only for authenticated clients: no insert/update/delete grants or policies.
