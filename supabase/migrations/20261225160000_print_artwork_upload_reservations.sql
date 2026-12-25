-- One-time, expiring ownership proofs for private print-artwork uploads.
-- The browser receives the reservation token, while only its SHA-256 digest is stored.
begin;

create table if not exists public.print_artwork_upload_reservations (
  object_path text primary key
    check (object_path ~ '^customer-artwork/[a-f0-9-]{36}/[^/]+$'),
  token_hash text not null
    check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  order_id uuid references public.print_orders(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint print_artwork_reservation_consumption_pair
    check ((consumed_at is null and order_id is null) or
           (consumed_at is not null and order_id is not null))
);

create index if not exists print_artwork_upload_reservations_expiry_idx
  on public.print_artwork_upload_reservations(expires_at);

alter table public.print_artwork_upload_reservations enable row level security;
alter table public.print_artwork_upload_reservations force row level security;

revoke all on public.print_artwork_upload_reservations from anon, authenticated;
grant all on public.print_artwork_upload_reservations to service_role;

create or replace function public.consume_print_artwork_upload_reservations(
  p_order_id uuid,
  p_reservations jsonb
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_requested_count integer;
  v_distinct_count integer;
  v_updated_count integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Not authorized to consume artwork reservations';
  end if;

  if p_order_id is null or jsonb_typeof(p_reservations) is distinct from 'array' then
    raise exception 'Invalid artwork reservation request';
  end if;

  v_requested_count := jsonb_array_length(p_reservations);
  select count(distinct x.object_path)
    into v_distinct_count
  from jsonb_to_recordset(p_reservations) as x(object_path text, token_hash text);

  if v_requested_count < 1 or v_requested_count > 10
     or v_distinct_count <> v_requested_count then
    raise exception 'Invalid or duplicate artwork reservations';
  end if;

  update public.print_artwork_upload_reservations r
  set consumed_at = statement_timestamp(),
      order_id = p_order_id
  from jsonb_to_recordset(p_reservations) as x(object_path text, token_hash text)
  where r.object_path = x.object_path
    and r.token_hash = x.token_hash
    and r.expires_at > statement_timestamp()
    and r.consumed_at is null
    and r.order_id is null;

  get diagnostics v_updated_count = row_count;
  if v_updated_count <> v_requested_count then
    raise exception 'One or more artwork reservations are invalid, expired, or already used';
  end if;

  return true;
end;
$function$;

revoke all on function public.consume_print_artwork_upload_reservations(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.consume_print_artwork_upload_reservations(uuid, jsonb) to service_role;

commit;

-- Verify table protections and RPC permissions after applying this migration.
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'print_artwork_upload_reservations';

select
  has_function_privilege('anon', 'public.consume_print_artwork_upload_reservations(uuid,jsonb)', 'execute') as anon_can_consume,
  has_function_privilege('authenticated', 'public.consume_print_artwork_upload_reservations(uuid,jsonb)', 'execute') as authenticated_can_consume,
  has_function_privilege('service_role', 'public.consume_print_artwork_upload_reservations(uuid,jsonb)', 'execute') as service_role_can_consume;
