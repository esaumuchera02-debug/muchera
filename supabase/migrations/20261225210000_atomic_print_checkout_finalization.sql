-- Atomically create a print order, claim its welcome discount, and consume artwork reservations.
-- All checks and writes run in one transaction; any failure rolls back every change.
begin;

create or replace function public.finalize_print_order_checkout(
  p_order jsonb,
  p_reservations jsonb,
  p_discount_session_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_order public.print_orders%rowtype;
  v_email text;
  v_requested_count integer;
  v_distinct_count integer;
  v_updated_count integer;
  v_verification public.print_discount_verifications%rowtype;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Not authorized to finalize print checkout';
  end if;

  if p_order is null or jsonb_typeof(p_order) is distinct from 'object'
     or p_reservations is null or jsonb_typeof(p_reservations) is distinct from 'array' then
    raise exception 'Invalid print checkout payload';
  end if;

  v_requested_count := jsonb_array_length(p_reservations);
  select count(distinct x.object_path)
    into v_distinct_count
  from jsonb_to_recordset(p_reservations) as x(object_path text, token_hash text);

  if v_requested_count < 1 or v_requested_count > 10
     or v_distinct_count <> v_requested_count
     or exists (
       select 1
       from jsonb_to_recordset(p_reservations) as x(object_path text, token_hash text)
       where x.object_path is null
          or x.token_hash is null
          or x.token_hash !~ '^[0-9a-f]{64}$'
     ) then
    raise exception 'Invalid or duplicate artwork reservations';
  end if;

  v_email := nullif(lower(btrim(p_order->>'discount_email')), '');

  if v_email is null and p_discount_session_hash is not null then
    raise exception 'Unexpected discount verification session';
  end if;
  if v_email is not null and (
    p_discount_session_hash is null
    or p_discount_session_hash !~ '^[0-9a-f]{64}$'
    or lower(btrim(coalesce(p_order->>'customer_email', ''))) <> v_email
  ) then
    raise exception 'Invalid welcome discount claim';
  end if;

  -- Insert the complete server-validated order. The row and its notification
  -- trigger are part of this transaction and roll back if later checks fail.
  insert into public.print_orders (order_number, status_token_hash, customer_user_id, customer_name, customer_email, customer_phone, privacy_acknowledged_at, terms_accepted_at, age_or_guardian_confirmed_at, privacy_notice_version, terms_version, offers_opt_in, company_name, kra_pin, etims_requested, fulfilment_method, delivery_address, delivery_zone, delivery_notes, delivery_distance_km, matatu_destination, matatu_route, matatu_recipient, matatu_recipient_phone, turnaround, preferred_date, items, artwork_files, subtotal, discount_email, discount_amount, delivery_fee, turnaround_fee, total_amount, payment_phone)
  select r.order_number, r.status_token_hash, r.customer_user_id, r.customer_name, r.customer_email, r.customer_phone, r.privacy_acknowledged_at, r.terms_accepted_at, r.age_or_guardian_confirmed_at, r.privacy_notice_version, r.terms_version, r.offers_opt_in, r.company_name, r.kra_pin, r.etims_requested, r.fulfilment_method, r.delivery_address, r.delivery_zone, r.delivery_notes, r.delivery_distance_km, r.matatu_destination, r.matatu_route, r.matatu_recipient, r.matatu_recipient_phone, r.turnaround, r.preferred_date, r.items, r.artwork_files, r.subtotal, r.discount_email, r.discount_amount, r.delivery_fee, r.turnaround_fee, r.total_amount, r.payment_phone
  from jsonb_populate_record(null::public.print_orders, p_order) as r
  returning * into v_order;

  if v_email is not null then
    select *
      into v_verification
    from public.print_discount_verifications
    where email = v_email
      and session_token_hash = p_discount_session_hash
    for update;

    if not found
       or v_verification.verified_at is null
       or v_verification.consumed_at is not null
       or v_verification.expires_at <= statement_timestamp() then
      raise exception 'Welcome discount verification is invalid, expired, or already used';
    end if;

    if exists (
      select 1
      from public.print_orders o
      where lower(o.customer_email) = v_email
        and o.id <> v_order.id
        and o.status in ('paid', 'processing', 'ready', 'completed')
    ) then
      raise exception 'Welcome discount is not available for this email';
    end if;

    -- Expired unpaid reservations may be released, matching the existing
    -- eligibility policy. Paid/redeemed reservations are never released.
    delete from public.print_discount_redemptions r
    where r.email = v_email
      and r.redeemed_at is null
      and r.reserved_until <= statement_timestamp();

    insert into public.print_discount_redemptions(email, order_id, reserved_until)
    values (v_email, v_order.id, statement_timestamp() + interval '24 hours');

    update public.print_discount_verifications
    set consumed_at = statement_timestamp()
    where email = v_email
      and session_token_hash = p_discount_session_hash
      and consumed_at is null;

    get diagnostics v_updated_count = row_count;
    if v_updated_count <> 1 then
      raise exception 'Welcome discount verification could not be consumed';
    end if;
  end if;

  update public.print_artwork_upload_reservations r
  set consumed_at = statement_timestamp(),
      order_id = v_order.id
  from jsonb_to_recordset(p_reservations) as x(object_path text, token_hash text)
  where r.object_path = x.object_path
    and r.token_hash = x.token_hash
    and r.expires_at > statement_timestamp()
    and r.consumed_at is null
    and r.order_id is null;

  get diagnostics v_updated_count = row_count;
  if v_updated_count <> v_requested_count then
    raise exception 'One or more artwork reservations are invalid, expired, or already used';
  end if;

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'total_amount', v_order.total_amount
  );
end;
$function$;

revoke all on function public.finalize_print_order_checkout(jsonb, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.finalize_print_order_checkout(jsonb, jsonb, text)
  to service_role;

commit;
