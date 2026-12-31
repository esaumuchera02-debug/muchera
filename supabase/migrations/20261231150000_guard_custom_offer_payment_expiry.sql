-- Enforce custom-offer payment eligibility at the database boundary.
-- A valid payment attempt must be reserved before the offer expires. Once a
-- pending attempt is created in time, its later verified provider callback may
-- still settle normally; this avoids rejecting a charge that was already sent.
begin;

create or replace function public.guard_custom_offer_payment_insert()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
declare
  v_status text;
  v_expires_at timestamptz;
  v_total_amount numeric(12,2);
  v_paid_amount numeric(12,2);
begin
  select o.status, o.expires_at, o.total_amount
    into v_status, v_expires_at, v_total_amount
  from public.custom_offers o
  where o.id = new.offer_id
  for update;

  if not found then
    raise exception 'Custom offer not found';
  end if;

  if v_status not in ('accepted', 'partially_paid') then
    raise exception 'Custom offer is not open for payment';
  end if;

  if v_expires_at is not null and v_expires_at <= clock_timestamp() then
    raise exception 'Custom offer has expired';
  end if;

  select coalesce(sum(p.amount), 0)
    into v_paid_amount
  from public.custom_offer_payments p
  where p.offer_id = new.offer_id
    and p.status = 'paid';

  if new.amount <= 0 or new.amount > v_total_amount - v_paid_amount then
    raise exception 'Payment exceeds the remaining custom-offer balance';
  end if;

  return new;
end;
$function$;

drop trigger if exists custom_offer_payment_insert_guard on public.custom_offer_payments;
create trigger custom_offer_payment_insert_guard
before insert on public.custom_offer_payments
for each row execute function public.guard_custom_offer_payment_insert();

commit;

-- Verification: trigger and function must both exist.
select
  t.tgname as trigger_name,
  p.proname as function_name,
  t.tgenabled as trigger_enabled
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
join pg_proc p on p.oid = t.tgfoid
where n.nspname = 'public'
  and c.relname = 'custom_offer_payments'
  and t.tgname = 'custom_offer_payment_insert_guard';
