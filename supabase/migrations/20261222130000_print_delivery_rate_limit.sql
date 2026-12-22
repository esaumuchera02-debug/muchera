-- Distributed per-client rate limit for public delivery quote requests.
create table if not exists public.print_delivery_rate_limits (
  client_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);
revoke all on public.print_delivery_rate_limits from public, anon, authenticated;

create or replace function public.consume_print_delivery_rate_limit(p_client_key text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  now_at timestamptz := clock_timestamp();
  allowed boolean := false;
begin
  if p_client_key is null or length(p_client_key) < 32 or length(p_client_key) > 128 then return false; end if;
  insert into public.print_delivery_rate_limits (client_key, window_started_at, request_count, updated_at)
  values (p_client_key, now_at, 1, now_at)
  on conflict (client_key) do update
    set window_started_at = case when public.print_delivery_rate_limits.window_started_at <= now_at - interval '60 seconds' then now_at else public.print_delivery_rate_limits.window_started_at end,
        request_count = case when public.print_delivery_rate_limits.window_started_at <= now_at - interval '60 seconds' then 1 else public.print_delivery_rate_limits.request_count + 1 end,
        updated_at = now_at
  returning request_count <= 8 into allowed;
  return coalesce(allowed, false);
end;
$$;
revoke all on function public.consume_print_delivery_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_print_delivery_rate_limit(text) to service_role;
