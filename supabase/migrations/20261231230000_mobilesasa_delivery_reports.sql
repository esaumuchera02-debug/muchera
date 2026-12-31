begin;

create table if not exists public.mobilesasa_delivery_reports (
  id bigint generated always as identity primary key,
  reference text not null,
  status text not null check (status in ('Delivered','Failed','Rejected','Expired','Unreachable','Sent')),
  delivery_status text,
  delivery_time text,
  tracking_id text,
  msisdn text,
  cost numeric(12,4),
  sender text,
  gateway text,
  delivery_code text,
  description text,
  provider_created_at timestamptz,
  provider_updated_at timestamptz,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mobilesasa_delivery_reports_reference_status_key unique (reference, status)
);

create index if not exists mobilesasa_delivery_reports_received_at_idx
  on public.mobilesasa_delivery_reports (received_at desc);
create index if not exists mobilesasa_delivery_reports_tracking_id_idx
  on public.mobilesasa_delivery_reports (tracking_id)
  where tracking_id is not null;

alter table public.mobilesasa_delivery_reports enable row level security;
revoke all on public.mobilesasa_delivery_reports from public, anon, authenticated;
grant all on public.mobilesasa_delivery_reports to service_role;
grant usage, select on sequence public.mobilesasa_delivery_reports_id_seq to service_role;

comment on table public.mobilesasa_delivery_reports is
  'Private, idempotent Mobile Sasa SMS delivery-report ledger. Only the service role may write or read provider callbacks.';

commit;
