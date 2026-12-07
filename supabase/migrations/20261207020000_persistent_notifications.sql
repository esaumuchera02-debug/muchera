-- Persistent in-app notifications for client and studio project activity.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  href text not null default '/projects',
  entity_type text,
  entity_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists notifications_recipient_created_idx
  on public.notifications (recipient_user_id, created_at desc);
create index if not exists notifications_unread_idx
  on public.notifications (recipient_user_id, read_at)
  where read_at is null;

alter table public.notifications enable row level security;
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications" on public.notifications
  for select to authenticated using (recipient_user_id = auth.uid());
drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read" on public.notifications
  for update to authenticated using (recipient_user_id = auth.uid())
  with check (recipient_user_id = auth.uid());
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications" on public.notifications
  for delete to authenticated using (recipient_user_id = auth.uid());

create or replace function public.create_user_notification(
  p_user_id uuid, p_title text, p_message text, p_href text,
  p_entity_type text default null, p_entity_id uuid default null
) returns void language plpgsql security definer set search_path = public
as $$
begin
  if p_user_id is null or length(trim(coalesce(p_title,''))) = 0 then return; end if;
  insert into public.notifications(recipient_user_id,title,message,href,entity_type,entity_id)
  values (p_user_id,left(p_title,120),left(coalesce(p_message,''),500),coalesce(p_href,'/projects'),p_entity_type,p_entity_id);
end;
$$;

create or replace function public.notify_project_changes()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_changed text := '';
begin
  if new.status is distinct from old.status then v_changed := v_changed || 'status'; end if;
  if new.progress_note is distinct from old.progress_note then
    if v_changed <> '' then v_changed := v_changed || ', '; end if;
    v_changed := v_changed || 'update';
  end if;
  if new.payment_stage is distinct from old.payment_stage then
    if v_changed <> '' then v_changed := v_changed || ', '; end if;
    v_changed := v_changed || 'payment stage';
  end if;
  if new.delivery_files is distinct from old.delivery_files then
    if v_changed <> '' then v_changed := v_changed || ', '; end if;
    v_changed := v_changed || 'delivery files';
  end if;
  if v_changed = '' then return new; end if;

  if exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    perform public.create_user_notification(new.user_id,'Your project has been updated',
      new.title || ': ' || v_changed || ' changed. Open your project to see the details.',
      '/projects/' || new.id::text,'project',new.id);
  else
    perform public.create_user_notification(admin.user_id,'Client project activity',
      new.title || ': project details were updated by the client.',
      '/admin','project',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$$;

drop trigger if exists client_project_notification_trigger on public.client_projects;
create trigger client_project_notification_trigger
after update on public.client_projects
for each row execute function public.notify_project_changes();

create or replace function public.notify_quote_changes()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_project public.client_projects%rowtype;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;

  if tg_op = 'INSERT' and new.status = 'sent' then
    perform public.create_user_notification(v_project.user_id,'A new quote is ready',
      'Muchera has sent a formal quote for ' || v_project.title || '. Review it in your project portal.',
      '/projects/' || v_project.id::text,'quote',new.id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('accepted','declined') then
    perform public.create_user_notification(admin.user_id,
      case when new.status = 'accepted' then 'Quote accepted' else 'Quote declined' end,
      v_project.contact_name || ' has ' || new.status || ' the quote for ' || v_project.title || '.',
      '/admin','quote',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$$;

drop trigger if exists project_quote_notification_trigger on public.project_quotes;
create trigger project_quote_notification_trigger
after insert or update of status on public.project_quotes
for each row execute function public.notify_quote_changes();

create or replace function public.notify_payment_changes()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_project public.client_projects%rowtype;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;

  if tg_op = 'INSERT' and new.status = 'pending' then
    perform public.create_user_notification(v_project.user_id,'M-PESA payment requested',
      'A payment request is ready for ' || v_project.title || '. Check your project portal and phone.',
      '/projects/' || v_project.id::text,'payment',new.id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('paid','failed') then
    perform public.create_user_notification(v_project.user_id,
      case when new.status = 'paid' then 'Payment confirmed' else 'Payment not completed' end,
      case when new.status = 'paid' then 'Your payment for ' || v_project.title || ' has been verified by Safaricom.' else 'The payment attempt for ' || v_project.title || ' was not completed.' end,
      '/projects/' || v_project.id::text,'payment',new.id);
    perform public.create_user_notification(admin.user_id,
      case when new.status = 'paid' then 'Client payment confirmed' else 'Client payment failed' end,
      v_project.contact_name || ': payment for ' || v_project.title || ' is ' || new.status || '.',
      '/admin','payment',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$$;

drop trigger if exists project_payment_notification_trigger on public.project_payments;
create trigger project_payment_notification_trigger
after insert or update of status on public.project_payments
for each row execute function public.notify_payment_changes();

create or replace function public.notify_new_service_enquiry()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  perform public.create_user_notification(admin.user_id,'New service enquiry',
    new.customer_name || ' submitted an enquiry for ' || new.service_name || '.',
    '/admin','enquiry',new.id)
  from public.user_roles admin where admin.role = 'admin';
  return new;
end;
$$;

drop trigger if exists service_enquiry_notification_trigger on public.service_enquiries;
create trigger service_enquiry_notification_trigger
after insert on public.service_enquiries
for each row execute function public.notify_new_service_enquiry();

revoke all on function public.create_user_notification(uuid,text,text,text,text,uuid) from public, anon, authenticated;
