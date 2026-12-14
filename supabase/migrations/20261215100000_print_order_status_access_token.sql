-- Guest checkout capability token: store only a SHA-256 hash, never the bearer token.
alter table public.print_orders
  add column if not exists status_token_hash text;

alter table public.print_orders
  add constraint print_orders_status_token_hash_format
  check (status_token_hash is null or status_token_hash ~ '^[0-9a-f]{64}$');
