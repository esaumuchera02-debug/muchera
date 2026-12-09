create extension if not exists pgcrypto;

create table if not exists public.custom_offer_sales (
  id uuid primary key default gen_random_uuid(),
  offer_number text not null unique,
  client_name text not null,
  client_phone text,
  service_description text not null,
  subtotal numeric(12,0) not null check (subtotal > 0),
  discount numeric(12,0) not null default 0 check (discount >= 0),
  amount_kes numeric(12,0) not null check (amount_kes > 0),
  payment_method text not null check (payment_method in ('mpesa','cash','direct_till')),
  payment_reference text,
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','payment_failed')),
  created_by uuid not null references auth.users(id),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.custom_offer_sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.custom_offer_sales(id) on delete cascade,
  phone text not null check (phone ~ '^254[71][0-9]{8}$'),
  amount numeric(12,0) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending','paid','failed')),
  merchant_request_id text,
  checkout_request_id text unique,
  mpesa_receipt text unique,
  result_code text,
  result_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists custom_offer_sales_created_idx on public.custom_offer_sales(created_at desc);
create index if not exists custom_offer_sale_payments_sale_idx on public.custom_offer_sale_payments(sale_id,created_at desc);
alter table public.custom_offer_sales enable row level security;
alter table public.custom_offer_sale_payments enable row level security;
revoke all on public.custom_offer_sales, public.custom_offer_sale_payments from anon, authenticated;
grant select on public.custom_offer_sales, public.custom_offer_sale_payments to authenticated;
create policy "Studio admins read custom offer sales" on public.custom_offer_sales for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Studio admins read custom offer sale payments" on public.custom_offer_sale_payments for select to authenticated using (public.has_role(auth.uid(),'admin'));
