-- Bind first-order discount verification to one short-lived checkout session.
begin;

alter table public.print_discount_verifications
  add column if not exists session_token_hash text,
  add column if not exists consumed_at timestamptz;

alter table public.print_discount_verifications
  drop constraint if exists print_discount_session_token_hash_format;
alter table public.print_discount_verifications
  add constraint print_discount_session_token_hash_format
  check (session_token_hash is null or session_token_hash ~ '^[0-9a-f]{64}$');

create index if not exists print_discount_verifications_session_idx
  on public.print_discount_verifications(email, session_token_hash, expires_at);

alter table public.print_discount_verifications enable row level security;
revoke all on public.print_discount_verifications from anon, authenticated;
grant all on public.print_discount_verifications to service_role;

commit;

select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'print_discount_verifications'
  and column_name in ('session_token_hash','consumed_at')
order by column_name;
