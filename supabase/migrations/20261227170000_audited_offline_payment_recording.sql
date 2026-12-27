-- Audited offline payment recording for print orders and project invoices.
begin;

alter table public.print_order_payments
  alter column phone drop not null,
  add column if not exists payment_method text not null default 'mpesa';

-- Replace legacy phone/method checks so offline methods never need a fabricated phone.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.print_order_payments'::regclass
      and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%phone%' or pg_get_constraintdef(oid) ilike '%payment_method%')
  loop
    execute format('alter table public.print_order_payments drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.print_order_payments
  add constraint print_order_payments_payment_method_check
  check (
    (payment_method = 'mpesa' and phone is not null and phone ~ '^254[17][0-9]{8}$' and paypal_session_id is null)
    or (payment_method = 'paypal' and phone is null and paypal_session_id is not null)
    or (payment_method in ('cash','bank_transfer','direct_till') and phone is null and paypal_session_id is null)
  );

-- The existing created_by field identifies the studio operator on project payment rows.

-- Internal references and notes live in an admin-only audit table, not client-readable payment rows.
create table if not exists public.offline_payment_audit (
  id uuid primary key default gen_random_uuid(),
  ledger text not null check (ledger in ('print','project')),
  payment_id uuid not null,
  payment_method text not null check (payment_method in ('cash','bank_transfer','direct_till')),
  reference text,
  notes text,
  recorded_by uuid not null references auth.users(id),
  recorded_at timestamptz not null default now(),
  unique (ledger, payment_id)
);
alter table public.offline_payment_audit enable row level security;
revoke all on public.offline_payment_audit from anon, authenticated;
grant select on public.offline_payment_audit to authenticated;
drop policy if exists "Studio admins read offline payment audit" on public.offline_payment_audit;
create policy "Studio admins read offline payment audit"
  on public.offline_payment_audit for select to authenticated
  using (public.has_role(auth.uid(),'admin'));

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.project_payments'::regclass
      and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%phone%' or pg_get_constraintdef(oid) ilike '%payment_method%')
  loop
    execute format('alter table public.project_payments drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.project_payments
  add constraint project_payments_payment_method_check
  check (
    (payment_method = 'mpesa' and phone is not null and phone ~ '^254[17][0-9]{8}$' and paypal_session_id is null)
    or (payment_method = 'paypal' and phone is null and paypal_session_id is not null)
    or (payment_method in ('cash','bank_transfer','direct_till') and phone is null and paypal_session_id is null)
  );

create or replace function public.record_offline_print_order_payment(
  p_order_id uuid,
  p_method text,
  p_reference text,
  p_notes text,
  p_recorded_by uuid
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_order public.print_orders%rowtype;
  v_payment_id uuid;
  v_now timestamptz := now();
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Not authorized'; end if;
  if p_method not in ('cash','bank_transfer','direct_till') then raise exception 'Invalid offline payment method'; end if;
  if p_method in ('bank_transfer','direct_till') and nullif(trim(p_reference),'') is null then raise exception 'A bank or till transaction reference is required'; end if;
  if p_recorded_by is null then raise exception 'Recording administrator is required'; end if;
  select * into v_order from public.print_orders where id = p_order_id for update;
  if not found then raise exception 'Print order not found'; end if;
  if v_order.status not in ('awaiting_payment','payment_pending','payment_failed') then raise exception 'Print order is not awaiting payment'; end if;
  if exists (select 1 from public.print_order_payments where order_id = p_order_id and status = 'paid') then raise exception 'This print order already has a paid payment record'; end if;
  if exists (select 1 from public.print_order_payments where order_id = p_order_id and status = 'pending') then raise exception 'A provider payment is still pending. Reconcile it before recording an offline payment'; end if;

  insert into public.print_order_payments(
    order_id, amount, phone, status, result_code, result_description,
    payment_method, paid_at, created_at, updated_at
  ) values (
    v_order.id, v_order.total_amount, null, 'paid', 'OFFLINE_RECORDED',
    'Offline payment recorded by studio administrator.',
    p_method, v_now, v_now, v_now
  ) returning id into v_payment_id;

  insert into public.offline_payment_audit(ledger,payment_id,payment_method,reference,notes,recorded_by)
    values ('print',v_payment_id,p_method,nullif(trim(p_reference),''),nullif(trim(p_notes),''),p_recorded_by);

  update public.print_orders set status = 'paid', paid_at = v_now, updated_at = v_now where id = v_order.id;
  return jsonb_build_object('success',true,'payment_id',v_payment_id,'order_id',v_order.id,'amount',v_order.total_amount,'paid_at',v_now);
end;
$$;

create or replace function public.record_offline_project_payment(
  p_quote_id uuid,
  p_payment_type text,
  p_method text,
  p_reference text,
  p_notes text,
  p_recorded_by uuid
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_quote public.project_quotes%rowtype;
  v_project public.client_projects%rowtype;
  v_amount numeric(12,2);
  v_payment_id uuid;
  v_now timestamptz := now();
begin
  if auth.role() is distinct from 'service_role' then raise exception 'Not authorized'; end if;
  if p_method not in ('cash','bank_transfer','direct_till') then raise exception 'Invalid offline payment method'; end if;
  if p_method in ('bank_transfer','direct_till') and nullif(trim(p_reference),'') is null then raise exception 'A bank or till transaction reference is required'; end if;
  if p_payment_type not in ('deposit','full','balance') then raise exception 'Invalid invoice payment stage'; end if;
  if p_recorded_by is null then raise exception 'Recording administrator is required'; end if;

  select * into v_quote from public.project_quotes where id = p_quote_id for update;
  if not found or v_quote.status <> 'accepted' then raise exception 'Only an accepted project invoice can be paid'; end if;
  select * into v_project from public.client_projects where id = v_quote.project_id for update;
  if not found then raise exception 'Project not found'; end if;

  if v_quote.payment_plan = 'full_upfront' then
    if p_payment_type <> 'full' then raise exception 'This invoice requires full upfront payment'; end if;
    v_amount := v_quote.total_amount;
  elsif v_quote.payment_plan = '50_50' then
    if p_payment_type = 'deposit' then
      v_amount := ceil(v_quote.total_amount / 2);
    elsif p_payment_type = 'balance' then
      if not exists (select 1 from public.project_payments where quote_id = v_quote.id and payment_type = 'deposit' and status = 'paid') then
        raise exception 'The 50 percent deposit must be confirmed before recording the balance';
      end if;
      v_amount := v_quote.total_amount - ceil(v_quote.total_amount / 2);
    else
      raise exception 'This invoice requires a deposit and balance';
    end if;
  else
    raise exception 'Unsupported project payment plan';
  end if;

  if exists (select 1 from public.project_payments where quote_id = v_quote.id and payment_type = p_payment_type and status = 'paid') then
    raise exception 'This invoice stage is already paid';
  end if;
  if exists (select 1 from public.project_payments where quote_id = v_quote.id and payment_type = p_payment_type and status = 'pending') then
    raise exception 'A provider payment is still pending for this invoice stage. Reconcile it before recording an offline payment';
  end if;

  insert into public.project_payments(
    project_id, quote_id, payment_type, amount, phone, status, payment_method,
    created_by,
    result_description, paid_at, created_at, updated_at
  ) values (
    v_project.id, v_quote.id, p_payment_type, v_amount, null, 'paid', p_method,
    p_recorded_by,
    'Offline payment recorded by studio administrator.', v_now, v_now, v_now
  ) returning id into v_payment_id;

  insert into public.offline_payment_audit(ledger,payment_id,payment_method,reference,notes,recorded_by)
    values ('project',v_payment_id,p_method,nullif(trim(p_reference),''),nullif(trim(p_notes),''),p_recorded_by);

  update public.client_projects
    set payment_stage = case when p_payment_type = 'deposit' then 'funded' else 'settled' end
    where id = v_project.id;

  return jsonb_build_object('success',true,'payment_id',v_payment_id,'project_id',v_project.id,'quote_id',v_quote.id,'payment_type',p_payment_type,'amount',v_amount,'paid_at',v_now);
end;
$$;

revoke all on function public.record_offline_print_order_payment(uuid,text,text,text,uuid) from public, anon, authenticated;
revoke all on function public.record_offline_project_payment(uuid,text,text,text,text,uuid) from public, anon, authenticated;
grant execute on function public.record_offline_print_order_payment(uuid,text,text,text,uuid) to service_role;
grant execute on function public.record_offline_project_payment(uuid,text,text,text,text,uuid) to service_role;

commit;
