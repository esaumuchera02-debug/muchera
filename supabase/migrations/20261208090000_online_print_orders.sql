-- Online print orders and artwork uploads
create table if not exists public.print_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  offers_opt_in boolean not null default false,
  company_name text,
  kra_pin text,
  etims_requested boolean not null default false,
  fulfilment_method text not null check (fulfilment_method in ('delivery','pickup')),
  delivery_address text,
  delivery_zone text,
  delivery_notes text,
  turnaround text not null check (turnaround in ('Standard','Express','Rush')),
  preferred_date date,
  items jsonb not null,
  artwork_files jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null,
  delivery_fee numeric(12,2) not null default 0,
  turnaround_fee numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','payment_pending','paid','processing','ready','completed','cancelled','payment_failed')),
  payment_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists print_orders_created_idx on public.print_orders(created_at desc);
create table if not exists public.print_order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.print_orders(id) on delete cascade,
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
create index if not exists print_order_payments_order_idx on public.print_order_payments(order_id,created_at desc);
alter table public.print_orders enable row level security;
alter table public.print_order_payments enable row level security;
revoke all on public.print_orders, public.print_order_payments from anon, authenticated;
grant select on public.print_orders, public.print_order_payments to authenticated;
drop policy if exists "Studio admins read print orders" on public.print_orders;
create policy "Studio admins read print orders" on public.print_orders for select to authenticated using (public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins read print order payments" on public.print_order_payments;
create policy "Studio admins read print order payments" on public.print_order_payments for select to authenticated using (public.has_role(auth.uid(),'admin'));

-- Private bucket: customers may upload artwork but cannot list or download other customers' files.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('print-artwork','print-artwork',false,52428800,
  array['application/pdf','image/jpeg','image/png','image/tiff','application/postscript','application/illustrator','image/vnd.adobe.photoshop','application/octet-stream'])
on conflict (id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
