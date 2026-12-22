-- Secure first-print-order welcome offer with short-lived email verification.
alter table public.print_orders
  add column if not exists discount_email text,
  add column if not exists discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0);

create table if not exists public.print_discount_verifications (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  verified_at timestamptz,
  attempts integer not null default 0 check (attempts >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.print_discount_redemptions (
  email text primary key,
  order_id uuid not null unique references public.print_orders(id) on delete cascade,
  reserved_until timestamptz not null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.print_discount_verifications enable row level security;
alter table public.print_discount_redemptions enable row level security;
revoke all on public.print_discount_verifications, public.print_discount_redemptions from anon, authenticated;
grant select on public.print_discount_redemptions to authenticated;
drop policy if exists "Studio admins read print discount redemptions" on public.print_discount_redemptions;
create policy "Studio admins read print discount redemptions"
  on public.print_discount_redemptions for select to authenticated
  using (public.has_role(auth.uid(),'admin'));

create index if not exists print_discount_verifications_expiry_idx
  on public.print_discount_verifications(expires_at);
create index if not exists print_discount_redemptions_order_idx
  on public.print_discount_redemptions(order_id);
