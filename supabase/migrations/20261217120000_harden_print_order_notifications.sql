-- Ensure online print-order notifications cannot block customer checkout.
-- This is intentionally idempotent so it repairs environments where the
-- original persistent-notifications migration was not applied.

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
begin
  if p_user_id is null or length(trim(coalesce(p_title, ''))) = 0 then
    return;
  end if;

  insert into public.notifications (
    recipient_user_id, title, message, href, entity_type, entity_id
  ) values (
    p_user_id,
    left(p_title, 120),
    left(coalesce(p_message, ''), 500),
    coalesce(p_href, '/projects'),
    p_entity_type,
    p_entity_id
  );
end;
$$;

revoke all on function public.create_user_notification(uuid,text,text,text,text,uuid)
  from public, anon, authenticated;

create or replace function public.notify_print_order_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_number text;
begin
  if tg_table_name = 'print_orders' and tg_op = 'INSERT' then
    v_order_number := new.order_number;

    -- Notification delivery is best-effort: it must never roll back an order.
    begin
      perform public.create_user_notification(
        admin.user_id,
        'New online print order',
        'Order ' || v_order_number || ' has been placed and is awaiting payment.',
        '/admin?tab=print-orders',
        'print_order',
        new.id
      )
      from public.user_roles admin
      where admin.role = 'admin';
    exception when others then
      raise warning '[PRINT ORDER NOTIFICATION] Could not notify admins for order %: %',
        new.id, sqlerrm;
    end;

    return new;
  end if;

  if tg_table_name = 'print_order_payments'
     and tg_op = 'UPDATE'
     and new.status = 'paid'
     and old.status is distinct from new.status then
    select order_number
      into v_order_number
      from public.print_orders
      where id = new.order_id;

    -- Payment notification failures must not undo the payment callback either.
    begin
      perform public.create_user_notification(
        admin.user_id,
        'Print order payment received',
        'Payment confirmed for order ' || coalesce(v_order_number, '(unknown order)') || '.',
        '/admin?tab=print-orders',
        'print_order_payment',
        new.order_id
      )
      from public.user_roles admin
      where admin.role = 'admin';
    exception when others then
      raise warning '[PRINT PAYMENT NOTIFICATION] Could not notify admins for order %: %',
        new.order_id, sqlerrm;
    end;
  end if;

  return new;
end;
$$;

drop trigger if exists print_order_created_notification on public.print_orders;
create trigger print_order_created_notification
  after insert on public.print_orders
  for each row execute function public.notify_print_order_activity();

drop trigger if exists print_order_payment_notification on public.print_order_payments;
create trigger print_order_payment_notification
  after update of status on public.print_order_payments
  for each row execute function public.notify_print_order_activity();
