-- Reconcile online print-order columns and fulfilment constraints on deployments
-- where earlier checkout migrations were only partially applied.
alter table public.print_orders
  add column if not exists status_token_hash text,
  add column if not exists offers_opt_in boolean not null default false,
  add column if not exists company_name text,
  add column if not exists kra_pin text,
  add column if not exists etims_requested boolean not null default false,
  add column if not exists delivery_address text,
  add column if not exists delivery_zone text,
  add column if not exists delivery_notes text,
  add column if not exists delivery_distance_km numeric(8,1),
  add column if not exists matatu_destination text,
  add column if not exists matatu_route text,
  add column if not exists matatu_recipient text,
  add column if not exists matatu_recipient_phone text,
  add column if not exists preferred_date date,
  add column if not exists artwork_files jsonb not null default '[]'::jsonb,
  add column if not exists discount_email text,
  add column if not exists discount_amount numeric(12,2) not null default 0,
  add column if not exists payment_phone text;

-- Replace any older fulfilment check with the current supported methods.
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'print_orders'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%fulfilment_method%'
  loop
    execute format('alter table public.print_orders drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.print_orders
  add constraint print_orders_fulfilment_method_check
  check (fulfilment_method in ('delivery','pickup','matatu'));

-- Keep the guest-order bearer token stored only as a SHA-256 hex digest.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.print_orders'::regclass
      and conname = 'print_orders_status_token_hash_format'
  ) then
    alter table public.print_orders
      add constraint print_orders_status_token_hash_format
      check (status_token_hash is null or status_token_hash ~ '^[0-9a-f]{64}$');
  end if;
end $$;

alter table public.print_orders
  drop constraint if exists print_orders_delivery_distance_km_check;
alter table public.print_orders
  add constraint print_orders_delivery_distance_km_check
  check (delivery_distance_km is null or delivery_distance_km > 0);

alter table public.print_orders
  drop constraint if exists print_orders_discount_amount_check;
alter table public.print_orders
  add constraint print_orders_discount_amount_check
  check (discount_amount >= 0);
