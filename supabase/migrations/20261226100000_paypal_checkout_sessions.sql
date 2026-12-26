-- PayPal checkout sessions for print orders, custom offers and project invoices.
-- All writes are performed by trusted server-side code using the service role.
begin;

create table if not exists public.paypal_payment_sessions (
  id uuid primary key default gen_random_uuid(),
  flow_type text not null check (flow_type in ('print_order','custom_offer','project_invoice')),
  print_order_id uuid references public.print_orders(id) on delete restrict,
  custom_offer_id uuid references public.custom_offers(id) on delete restrict,
  project_quote_id uuid references public.project_quotes(id) on delete restrict,
  customer_email text not null,
  amount_kes numeric(12,2) not null check (amount_kes > 0),
  exchange_rate numeric(16,8) not null check (exchange_rate > 0),
  amount_usd numeric(12,2) not null check (amount_usd > 0),
  currency text not null default 'USD' check (currency = 'USD'),
  status text not null default 'created'
    check (status in ('created','approved','completed','failed','cancelled','expired')),
  paypal_order_id text unique,
  paypal_capture_id text unique,
  paypal_payer_id text,
  paypal_payer_email text,
  idempotency_key text not null unique,
  expires_at timestamptz not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz,
  constraint paypal_payment_sessions_source_check check (
    (flow_type = 'print_order' and print_order_id is not null and custom_offer_id is null and project_quote_id is null)
    or (flow_type = 'custom_offer' and custom_offer_id is not null and print_order_id is null and project_quote_id is null)
    or (flow_type = 'project_invoice' and project_quote_id is not null and print_order_id is null and custom_offer_id is null)
  )
);

create index if not exists paypal_payment_sessions_print_order_idx
  on public.paypal_payment_sessions(print_order_id, created_at desc)
  where print_order_id is not null;
create index if not exists paypal_payment_sessions_custom_offer_idx
  on public.paypal_payment_sessions(custom_offer_id, created_at desc)
  where custom_offer_id is not null;
create index if not exists paypal_payment_sessions_project_quote_idx
  on public.paypal_payment_sessions(project_quote_id, created_at desc)
  where project_quote_id is not null;
create index if not exists paypal_payment_sessions_status_expiry_idx
  on public.paypal_payment_sessions(status, expires_at);

create table if not exists public.paypal_webhook_events (
  id uuid primary key default gen_random_uuid(),
  paypal_event_id text not null unique,
  event_type text not null,
  resource_id text,
  processing_status text not null default 'received'
    check (processing_status in ('received','processed','ignored','failed')),
  processing_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists paypal_webhook_events_received_idx
  on public.paypal_webhook_events(received_at desc);

alter table public.paypal_payment_sessions enable row level security;
alter table public.paypal_webhook_events enable row level security;

revoke all on public.paypal_payment_sessions, public.paypal_webhook_events from anon, authenticated;
grant select on public.paypal_payment_sessions to authenticated;

drop policy if exists "Studio admins read PayPal payment sessions" on public.paypal_payment_sessions;
create policy "Studio admins read PayPal payment sessions"
  on public.paypal_payment_sessions for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Webhook event payloads and processing errors are server-only.
revoke all on public.paypal_webhook_events from anon, authenticated;

commit;
