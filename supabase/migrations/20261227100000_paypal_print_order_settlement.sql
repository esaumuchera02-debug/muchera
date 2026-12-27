-- Add an idempotent PayPal settlement path for print orders.
begin;

alter table public.print_order_payments
  alter column phone drop not null,
  add column if not exists payment_method text not null default 'mpesa'
    check (payment_method in ('mpesa','paypal')),
  add column if not exists paypal_session_id uuid references public.paypal_payment_sessions(id) on delete restrict;

alter table public.print_order_payments
  drop constraint if exists print_order_payments_payment_method_phone_check;
alter table public.print_order_payments
  add constraint print_order_payments_payment_method_phone_check
  check (
    (payment_method = 'mpesa' and phone is not null and phone ~ '^254[17][0-9]{8}$' and paypal_session_id is null)
    or (payment_method = 'paypal' and phone is null and paypal_session_id is not null)
  ) not valid;
alter table public.print_order_payments
  validate constraint print_order_payments_payment_method_phone_check;

create unique index if not exists print_order_payments_paypal_session_unique
  on public.print_order_payments(paypal_session_id)
  where paypal_session_id is not null;

create or replace function public.settle_paypal_print_order(
  p_session_id uuid,
  p_capture_id text,
  p_amount_usd numeric
) returns jsonb
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_session public.paypal_payment_sessions%rowtype;
  v_order public.print_orders%rowtype;
  v_payment public.print_order_payments%rowtype;
  v_now timestamptz := now();
  v_already_settled boolean := false;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Not authorized to settle PayPal print payments';
  end if;
  if p_session_id is null or p_capture_id is null or p_capture_id = ''
     or p_amount_usd is null or p_amount_usd <= 0 then
    raise exception 'Required PayPal settlement fields are missing';
  end if;

  select * into v_session
  from public.paypal_payment_sessions
  where id = p_session_id and flow_type = 'print_order'
  for update;
  if not found then raise exception 'PayPal print checkout session not found'; end if;
  if v_session.status not in ('created','approved','completed') then
    raise exception 'PayPal checkout session is not eligible for settlement';
  end if;

  if v_session.amount_usd <> p_amount_usd then
    raise exception 'PayPal capture amount does not match the saved session';
  end if;
  if v_session.paypal_capture_id is not null and v_session.paypal_capture_id <> p_capture_id then
    raise exception 'PayPal capture ID mismatch';
  end if;

  select * into v_order
  from public.print_orders
  where id = v_session.print_order_id
  for update;
  if not found then raise exception 'Associated print order not found'; end if;
  if v_order.total_amount <> v_session.amount_kes then
    raise exception 'PayPal session amount does not match the saved print order';
  end if;
  if v_order.status = 'cancelled' then
    raise exception 'Cancelled order requires administrator review';
  end if;
  if v_order.status not in ('awaiting_payment','payment_pending','payment_failed','paid','processing','completed') then
    raise exception 'Print order is not eligible for PayPal settlement';
  end if;

  select * into v_payment
  from public.print_order_payments
  where paypal_session_id = v_session.id
  for update;

  if found then
    v_already_settled := true;
    if v_payment.status <> 'paid' or v_payment.amount <> v_session.amount_kes then
      raise exception 'Existing PayPal print ledger row needs administrator reconciliation';
    end if;
  else
    insert into public.print_order_payments (
      order_id, amount, phone, status, result_code, result_description,
      payment_method, paypal_session_id, paid_at, updated_at
    ) values (
      v_order.id, v_session.amount_kes, null, 'paid', 'PAYPAL_COMPLETED',
      'PayPal capture verified server-side.', 'paypal', v_session.id, v_now, v_now
    ) returning * into v_payment;
  end if;

  update public.paypal_payment_sessions
  set status = 'completed',
      paypal_capture_id = p_capture_id,
      paid_at = coalesce(paid_at, v_now),
      updated_at = v_now
  where id = v_session.id;

  update public.print_orders
  set status = case when status in ('awaiting_payment','payment_pending','payment_failed') then 'paid' else status end,
      paid_at = coalesce(paid_at, v_now),
      updated_at = v_now
  where id = v_order.id;

  return jsonb_build_object(
    'success', true,
    'already_settled', v_already_settled,
    'payment_id', v_payment.id,
    'order_id', v_order.id
  );
end;
$function$;

revoke all on function public.settle_paypal_print_order(uuid,text,numeric) from public, anon, authenticated;
grant execute on function public.settle_paypal_print_order(uuid,text,numeric) to service_role;

commit;
