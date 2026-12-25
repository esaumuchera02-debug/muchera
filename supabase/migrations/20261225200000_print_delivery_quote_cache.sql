-- Short-lived delivery estimate cache keyed only by a SHA-256 digest.
-- No customer address or zone text is stored in this table.
begin;

create table if not exists public.print_delivery_quote_cache (
  destination_hash text primary key
    check (destination_hash ~ '^[0-9a-f]{64}$'),
  distance_km numeric(8,1) not null check (distance_km > 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  is_nairobi_county boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists print_delivery_quote_cache_expiry_idx
  on public.print_delivery_quote_cache(expires_at);

alter table public.print_delivery_quote_cache enable row level security;
revoke all on public.print_delivery_quote_cache from anon, authenticated;
grant all on public.print_delivery_quote_cache to service_role;

commit;

select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'print_delivery_quote_cache';
