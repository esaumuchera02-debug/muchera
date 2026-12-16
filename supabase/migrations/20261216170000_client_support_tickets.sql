-- Private customer support inbox with studio replies and in-app notifications.
create table if not exists public.client_support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_email text not null,
  subject text not null check (length(trim(subject)) between 4 and 140),
  category text not null check (category in ('order','payment','artwork','delivery','account','other')),
  reference text not null default '' check (length(reference) <= 100),
  message text not null check (length(trim(message)) between 10 and 4000),
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  admin_reply text,
  responded_by uuid references auth.users(id),
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists client_support_tickets_user_created_idx on public.client_support_tickets(user_id,created_at desc);
create index if not exists client_support_tickets_status_created_idx on public.client_support_tickets(status,created_at desc);
alter table public.client_support_tickets enable row level security;
revoke all on public.client_support_tickets from anon, authenticated;
grant select, insert, update on public.client_support_tickets to authenticated;
drop policy if exists "Customers and admins read support tickets" on public.client_support_tickets;
create policy "Customers and admins read support tickets" on public.client_support_tickets
  for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
drop policy if exists "Customers create their own support tickets" on public.client_support_tickets;
create policy "Customers create their own support tickets" on public.client_support_tickets
  for insert to authenticated with check (
    user_id = auth.uid() and client_email = lower(coalesce(auth.jwt() ->> 'email',''))
    and status = 'open' and admin_reply is null and responded_by is null and responded_at is null
  );
drop policy if exists "Studio admins reply to support tickets" on public.client_support_tickets;
create policy "Studio admins reply to support tickets" on public.client_support_tickets
  for update to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));
create or replace function public.set_client_support_ticket_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists client_support_ticket_updated_at on public.client_support_tickets;
create trigger client_support_ticket_updated_at before update on public.client_support_tickets
for each row execute function public.set_client_support_ticket_updated_at();
create or replace function public.notify_client_support_ticket_changes()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.create_user_notification(
      admin.user_id,'New customer support request',
      new.subject || ' · ' || new.category,
      '/admin?tab=support','support_ticket',new.id
    ) from public.user_roles admin where admin.role = 'admin';
  elsif tg_op = 'UPDATE' and (new.admin_reply is distinct from old.admin_reply or new.status is distinct from old.status) then
    perform public.create_user_notification(
      new.user_id,'Support request updated',
      case when new.admin_reply is not null then 'The studio replied to: ' || new.subject else 'Your request status is now ' || replace(new.status,'_',' ') || '.' end,
      '/projects?tab=help','support_ticket',new.id
    );
  end if;
  return new;
end;
$$;
drop trigger if exists client_support_ticket_notifications on public.client_support_tickets;
create trigger client_support_ticket_notifications after insert or update of admin_reply,status on public.client_support_tickets
for each row execute function public.notify_client_support_ticket_changes();
