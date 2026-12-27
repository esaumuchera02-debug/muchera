-- Append-only refund workflow and credit notes. Original payment rows/receipts remain immutable.
begin;

create table if not exists public.payment_refunds (
  id uuid primary key default gen_random_uuid(),
  ledger text not null check (ledger in ('print','project','sale','offer','paypal')),
  payment_id uuid not null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'KES' check (currency = 'KES'),
  reason text not null check (length(trim(reason)) between 5 and 1000),
  refund_method text not null check (refund_method in ('mpesa','bank_transfer','cash','paypal','direct_till')),
  status text not null default 'requested' check (status in ('requested','approved','processing','succeeded','failed','rejected')),
  external_reference text,
  internal_note text,
  requested_by uuid not null references auth.users(id),
  processed_by uuid references auth.users(id),
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists payment_refunds_status_created_idx on public.payment_refunds(status, requested_at desc);
create index if not exists payment_refunds_payment_idx on public.payment_refunds(ledger,payment_id,requested_at desc);

create table if not exists public.payment_refund_events (
  id uuid primary key default gen_random_uuid(),
  refund_id uuid not null references public.payment_refunds(id) on delete restrict,
  from_status text,
  to_status text not null,
  note text,
  actor_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists payment_refund_events_refund_idx on public.payment_refund_events(refund_id,created_at);

create table if not exists public.credit_notes (
  id uuid primary key default gen_random_uuid(),
  refund_id uuid not null unique references public.payment_refunds(id) on delete restrict,
  credit_note_number text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  reason text not null,
  issued_by uuid not null references auth.users(id),
  issued_at timestamptz not null default now(),
  status text not null default 'issued' check (status in ('issued','void'))
);

alter table public.payment_refunds enable row level security;
alter table public.payment_refund_events enable row level security;
alter table public.credit_notes enable row level security;
revoke all on public.payment_refunds, public.payment_refund_events, public.credit_notes from anon, authenticated;
grant select on public.payment_refunds, public.payment_refund_events, public.credit_notes to authenticated;

drop policy if exists "Studio admins read payment refunds" on public.payment_refunds;
create policy "Studio admins read payment refunds" on public.payment_refunds for select to authenticated using (public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins read payment refund events" on public.payment_refund_events;
create policy "Studio admins read payment refund events" on public.payment_refund_events for select to authenticated using (public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins read credit notes" on public.credit_notes;
create policy "Studio admins read credit notes" on public.credit_notes for select to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.admin_create_payment_refund(
  p_ledger text, p_payment_id uuid, p_amount numeric, p_reason text,
  p_method text, p_requested_by uuid, p_internal_note text default null
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_paid numeric(12,2);
  v_status text;
  v_refund_id uuid;
  v_already numeric(12,2);
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Not authorized'; end if;
  if p_ledger not in ('print','project','sale','offer','paypal') then raise exception 'Invalid payment ledger'; end if;
  if p_method not in ('mpesa','bank_transfer','cash','paypal','direct_till') then raise exception 'Invalid refund method'; end if;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount,2) then raise exception 'Enter a valid refund amount'; end if;
  if length(trim(coalesce(p_reason,''))) < 5 then raise exception 'A refund reason is required'; end if;
  if p_requested_by is null then raise exception 'Administrator is required'; end if;

  if p_ledger = 'paypal' then
    select amount_kes, status into v_paid,v_status from public.paypal_payment_sessions where id=p_payment_id for update;
    if v_status <> 'completed' then raise exception 'Only completed PayPal captures can be refunded'; end if;
  elsif p_ledger = 'print' then
    select amount,status into v_paid,v_status from public.print_order_payments where id=p_payment_id for update;
    if v_status <> 'paid' then raise exception 'Only confirmed paid print payments can be refunded'; end if;
  elsif p_ledger = 'project' then
    select amount,status into v_paid,v_status from public.project_payments where id=p_payment_id for update;
    if v_status <> 'paid' then raise exception 'Only confirmed paid project payments can be refunded'; end if;
  elsif p_ledger = 'sale' then
    select amount,status into v_paid,v_status from public.custom_offer_sale_payments where id=p_payment_id for update;
    if v_status <> 'paid' then raise exception 'Only confirmed paid sale payments can be refunded'; end if;
  else
    select amount,status into v_paid,v_status from public.custom_offer_payments where id=p_payment_id for update;
    if v_status <> 'paid' then raise exception 'Only confirmed paid offer payments can be refunded'; end if;
  end if;
  if v_paid is null then raise exception 'Paid payment record not found'; end if;
  select coalesce(sum(amount),0) into v_already from public.payment_refunds
    where ledger=p_ledger and payment_id=p_payment_id and status in ('requested','approved','processing','succeeded');
  if p_amount > v_paid - v_already then raise exception 'Refund exceeds the remaining refundable amount'; end if;

  insert into public.payment_refunds(ledger,payment_id,amount,reason,refund_method,internal_note,requested_by)
  values(p_ledger,p_payment_id,p_amount,trim(p_reason),p_method,nullif(trim(p_internal_note),''),p_requested_by)
  returning id into v_refund_id;
  insert into public.payment_refund_events(refund_id,from_status,to_status,note,actor_id)
  values(v_refund_id,null,'requested','Refund request recorded.',p_requested_by);
  return v_refund_id;
end;
$$;

create or replace function public.admin_update_payment_refund(
  p_refund_id uuid, p_status text, p_external_reference text,
  p_note text, p_actor uuid, p_issue_credit_note boolean default false
) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_refund public.payment_refunds%rowtype;
  v_number text;
  v_credit_id uuid;
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Not authorized'; end if;
  if p_status not in ('approved','processing','succeeded','failed','rejected') then raise exception 'Invalid refund status'; end if;
  if p_actor is null then raise exception 'Administrator is required'; end if;
  select * into v_refund from public.payment_refunds where id=p_refund_id for update;
  if not found then raise exception 'Refund request not found'; end if;
  if v_refund.status in ('succeeded','failed','rejected') then raise exception 'This refund request is already closed'; end if;
  if p_status='succeeded' and nullif(trim(p_external_reference),'') is null then
    raise exception 'Enter the provider or bank confirmation reference before marking a refund successful';
  end if;
  if p_status='processing' and v_refund.status not in ('approved','processing') then raise exception 'Approve the refund before processing it'; end if;
  if p_status='succeeded' and v_refund.status not in ('approved','processing') then raise exception 'Approve and process the refund before confirming success'; end if;
  if p_status='approved' and v_refund.status <> 'requested' then raise exception 'Only requested refunds can be approved'; end if;
  if p_status in ('failed','rejected') and v_refund.status not in ('requested','approved','processing') then raise exception 'Refund cannot be closed from this state'; end if;

  update public.payment_refunds set status=p_status,
    external_reference=coalesce(nullif(trim(p_external_reference),''),external_reference),
    processed_by=p_actor, processed_at=case when p_status in ('succeeded','failed','rejected') then now() else processed_at end,
    updated_at=now(), internal_note=coalesce(nullif(trim(p_note),''),internal_note)
  where id=p_refund_id;
  insert into public.payment_refund_events(refund_id,from_status,to_status,note,actor_id)
  values(p_refund_id,v_refund.status,p_status,nullif(trim(p_note),''),p_actor);

  if p_status='succeeded' and p_issue_credit_note then
    v_number := 'CN-' || to_char(now() at time zone 'Africa/Nairobi','YYMMDD') || '-' || upper(substr(replace(p_refund_id::text,'-',''),1,8));
    insert into public.credit_notes(refund_id,credit_note_number,amount,reason,issued_by)
    values(p_refund_id,v_number,v_refund.amount,v_refund.reason,p_actor)
    on conflict (refund_id) do nothing returning id into v_credit_id;
  end if;
  return jsonb_build_object('refund_id',p_refund_id,'status',p_status,'credit_note_id',v_credit_id);
end;
$$;

revoke all on function public.admin_create_payment_refund(text,uuid,numeric,text,text,uuid,text) from public,anon,authenticated;
revoke all on function public.admin_update_payment_refund(uuid,text,text,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.admin_create_payment_refund(text,uuid,numeric,text,text,uuid,text) to service_role;
grant execute on function public.admin_update_payment_refund(uuid,text,text,text,uuid,boolean) to service_role;

commit;
