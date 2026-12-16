-- Status update email delivery audit for online print orders.
alter table public.print_orders
  add column if not exists status_email_status text not null default 'not_sent'
    check (status_email_status in ('not_sent','pending','sent','failed','suppressed')),
  add column if not exists status_email_sent_at timestamptz,
  add column if not exists status_email_error text;

create or replace function public.notify_print_order_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_order_number text;
begin
  if tg_table_name = 'print_orders' and tg_op = 'INSERT' then
    for v_order_number in select new.order_number loop
      perform public.create_user_notification(
        admin.user_id,
        'New online print order',
        'Order ' || v_order_number || ' has been placed and is awaiting payment.',
        '/admin?tab=print-orders',
        'print_order',
        new.id
      )
      from public.user_roles admin where admin.role = 'admin';
    end loop;
    return new;
  end if;
  if tg_table_name = 'print_order_payments' and tg_op = 'UPDATE'
     and new.status = 'paid' and old.status is distinct from new.status then
    select order_number into v_order_number from public.print_orders where id = new.order_id;
    perform public.create_user_notification(
      admin.user_id,
      'Print order payment received',
      'Payment confirmed for order ' || coalesce(v_order_number,'(unknown order)') || '.',
      '/admin?tab=print-orders',
      'print_order_payment',
      new.order_id
    )
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$$;
drop trigger if exists print_order_created_notification on public.print_orders;
create trigger print_order_created_notification after insert on public.print_orders
for each row execute function public.notify_print_order_activity();
drop trigger if exists print_order_payment_notification on public.print_order_payments;
create trigger print_order_payment_notification after update of status on public.print_order_payments
for each row execute function public.notify_print_order_activity();
