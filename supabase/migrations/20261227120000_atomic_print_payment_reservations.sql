-- Serialize M-PESA and PayPal reservations on the print-order row.
-- Both payment methods must reserve through these service-role RPCs before
-- making an external payment request.
begin;

create or replace function public.reserve_print_order_mpesa_payment(
  p_order_id uuid,
  p_phone text
) returns uuid
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_order public.print_orders%rowtype;
  v_payment_id uuid;
  v_now timestamptz := now();
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Not authorized to reserve M-PESA payments';
  end if;
  if p_order_id is null or p_phone is null or p_phone !~ '^254[17][0-9]{8}$' then
    raise exception 'A valid print order and M-PESA phone number are required';
  end if;

  select * into v_order
  from public.print_orders
  where id = p_order_id
  for update;
  if not found then raise exception 'Print order not found'; end if;
  if v_order.status in ('paid','processing','ready','completed') then
    raise exception 'This order has already been paid';
  end if;
  if v_order.status not in ('awaiting_payment','payment_pending','payment_failed') then
    raise exception 'This print order is not eligible for another M-PESA payment attempt';
  end if;

  if exists (
    select 1 from public.paypal_payment_sessions
    where print_order_id = v_order.id
      and flow_type = 'print_order'
      and status in ('created','approved')
      and expires_at > v_now
  ) then
    raise exception 'A PayPal checkout is still active for this order. Finish it or wait for it to expire before switching to M-PESA.';
  end if;

  if exists (
    select 1 from public.print_order_payments
    where order_id = v_order.id
      and payment_method = 'mpesa'
      and status = 'pending'
  ) then
    raise exception 'An M-PESA prompt is already pending for this order. Check its status before requesting another.';
  end if;

  if exists (
    select 1 from public.print_order_payments
    where order_id = v_order.id
      and payment_method = 'mpesa'
      and created_at > v_now - interval '60 seconds'
  ) then
    raise exception 'Please wait one minute before requesting another M-PESA prompt for this order.';
  end if;

  insert into public.print_order_payments(order_id, amount, phone, status, payment_method)
  values (v_order.id, v_order.total_amount, p_phone, 'pending', 'mpesa')
  returning id into v_payment_id;

  update public.print_orders
  set status = 'payment_pending',
      payment_phone = p_phone,
      updated_at = v_now
  where id = v_order.id;

  return v_payment_id;
end;
$function$;

revoke all on function public.reserve_print_order_mpesa_payment(uuid,text) from public, anon, authenticated;
grant execute on function public.reserve_print_order_mpesa_payment(uuid,text) to service_role;

create or replace function public.reserve_paypal_print_order_session(
  p_session_id uuid,
  p_order_id uuid,
  p_customer_email text,
  p_amount_kes numeric,
  p_exchange_rate numeric,
  p_amount_usd numeric,
  p_idempotency_key text,
  p_expires_at timestamptz,
  p_metadata jsonb default '{}'::jsonb
) returns uuid
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_order public.print_orders%rowtype;
  v_now timestamptz := now();
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Not authorized to reserve PayPal payments';
  end if;
  if p_session_id is null or p_order_id is null
     or p_customer_email is null or p_customer_email = ''
     or p_amount_kes is null or p_amount_kes <= 0
     or p_exchange_rate is null or p_exchange_rate <= 0
     or p_amount_usd is null or p_amount_usd <= 0
     or p_idempotency_key is null or p_idempotency_key = ''
     or p_expires_at is null or p_expires_at <= v_now
     or p_metadata is null then
    raise exception 'Required PayPal reservation fields are invalid';
  end if;

  select * into v_order
  from public.print_orders
  where id = p_order_id
  for update;
  if not found then raise exception 'Print order not found'; end if;
  if v_order.status not in ('awaiting_payment','payment_failed') then
    raise exception 'This print order is not eligible for a new PayPal checkout';
  end if;
  if v_order.total_amount <> p_amount_kes then
    raise exception 'PayPal amount does not match the saved print order';
  end if;

  if exists (
    select 1 from public.print_order_payments
    where order_id = v_order.id
      and payment_method = 'mpesa'
      and status = 'pending'
  ) then
    raise exception 'An M-PESA prompt is still pending for this order. Resolve it before switching to PayPal.';
  end if;

  if exists (
    select 1 from public.paypal_payment_sessions
    where print_order_id = v_order.id
      and flow_type = 'print_order'
      and status in ('created','approved')
      and expires_at > v_now
  ) then
    raise exception 'A PayPal checkout is already active for this order. Resume the existing checkout instead.';
  end if;

  insert into public.paypal_payment_sessions(
    id, flow_type, print_order_id, customer_email, amount_kes,
    exchange_rate, amount_usd, idempotency_key, expires_at, metadata
  ) values (
    p_session_id, 'print_order', v_order.id, p_customer_email, p_amount_kes,
    p_exchange_rate, p_amount_usd, p_idempotency_key, p_expires_at, p_metadata
  );

  return p_session_id;
end;
$function$;

revoke all on function public.reserve_paypal_print_order_session(uuid,uuid,text,numeric,numeric,numeric,text,timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.reserve_paypal_print_order_session(uuid,uuid,text,numeric,numeric,numeric,text,timestamptz,jsonb) to service_role;

commit;
