-- Private, request-specific fulfilment documents for Privacy Centre access requests.
alter table public.privacy_data_requests
  add column if not exists response_file_path text,
  add column if not exists response_file_name text,
  add column if not exists response_uploaded_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('privacy-request-responses', 'privacy-request-responses', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];

drop policy if exists "Studio admins upload privacy response documents" on storage.objects;
create policy "Studio admins upload privacy response documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'privacy-request-responses'
  and (storage.foldername(name))[1] = 'requests'
  and public.has_role(auth.uid(), 'admin')
);

drop policy if exists "Studio admins read privacy response documents" on storage.objects;
create policy "Studio admins read privacy response documents"
on storage.objects for select to authenticated
using (bucket_id = 'privacy-request-responses' and public.has_role(auth.uid(), 'admin'));

drop policy if exists "Studio admins delete privacy response documents" on storage.objects;
create policy "Studio admins delete privacy response documents"
on storage.objects for delete to authenticated
using (bucket_id = 'privacy-request-responses' and public.has_role(auth.uid(), 'admin'));

alter table public.privacy_data_request_events
  drop constraint if exists privacy_data_request_events_event_type_check;
alter table public.privacy_data_request_events
  add constraint privacy_data_request_events_event_type_check
  check (event_type in ('request_received','status_changed','identity_status_changed','decision_note_updated','response_document_attached'));

create or replace function public.log_privacy_data_request_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $privacy$
begin
  if tg_op = 'INSERT' then
    insert into public.privacy_data_request_events
      (request_id, event_type, new_status, new_identity_status, actor_id)
    values (new.id, 'request_received', new.status, new.identity_status, auth.uid());
    return new;
  end if;

  if old.status is distinct from new.status then
    insert into public.privacy_data_request_events (request_id, event_type, old_status, new_status, actor_id)
    values (new.id, 'status_changed', old.status, new.status, auth.uid());
  end if;
  if old.identity_status is distinct from new.identity_status then
    insert into public.privacy_data_request_events (request_id, event_type, old_identity_status, new_identity_status, actor_id)
    values (new.id, 'identity_status_changed', old.identity_status, new.identity_status, auth.uid());
  end if;
  if old.decision_notes is distinct from new.decision_notes then
    insert into public.privacy_data_request_events (request_id, event_type, actor_id)
    values (new.id, 'decision_note_updated', auth.uid());
  end if;
  if old.response_file_path is distinct from new.response_file_path and new.response_file_path is not null then
    insert into public.privacy_data_request_events (request_id, event_type, actor_id)
    values (new.id, 'response_document_attached', auth.uid());
  end if;
  return new;
end;
$privacy$;

comment on column public.privacy_data_requests.response_file_path is
  'Private storage object path for the approved client-facing response PDF; signed URLs are issued only after verified ownership checks.';
