-- Custom Offers: independent quotes and verified M-PESA payments.
create extension if not exists pgcrypto;

create table if not exists public.custom_offers (
  id uuid primary key default gen_random_uuid(),
  offer_number text not null unique,
  access_token_hash text not null unique,
  client_name text not null,
  client_email text not null,
  client_phone text not null,
  title text not null,
  description text,
  line_items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  total_amount numeric(12,2) not null check (total_amount > 0 and total_amount = round(total_amount,0)),
  deposit_amount numeric(12,2) not null default 0 check (deposit_amount >= 0 and deposit_amount <= total_amount and deposit_amount = round(deposit_amount,0)),
  notes text,
  terms text,
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined','partially_paid','paid','expired','cancelled')),
  expires_at timestamptz,
  accepted_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.custom_offer_payments (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.custom_offers(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0 and amount = round(amount,0)),
  phone text not null check (phone ~ '^254[17][0-9]{8}$'),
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
create index if not exists custom_offers_created_idx on public.custom_offers(created_at desc);
create index if not exists custom_offer_payments_offer_idx on public.custom_offer_payments(offer_id,created_at desc);
-- One outstanding STK prompt per offer prevents parallel requests from overshooting the balance.
create unique index if not exists custom_offer_one_pending_payment_idx on public.custom_offer_payments(offer_id) where status = 'pending';
alter table public.custom_offers enable row level security;
alter table public.custom_offer_payments enable row level security;
revoke all on public.custom_offers, public.custom_offer_payments from anon, authenticated;
grant select on public.custom_offers, public.custom_offer_payments to authenticated;
create policy "Studio admins read custom offers" on public.custom_offers for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Studio admins read custom offer payments" on public.custom_offer_payments for select to authenticated using (public.has_role(auth.uid(),'admin'));
