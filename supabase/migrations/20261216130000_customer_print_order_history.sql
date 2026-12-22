-- Safe customer-facing print order history and reorder specifications.
create or replace function public.list_my_print_orders()
returns table(
  order_id uuid,
  order_number text,
  status text,
  created_at timestamptz,
  total_amount numeric,
  fulfilment_method text,
  items jsonb
)
language sql stable security definer set search_path = public
as $$
  select
    o.id,
    o.order_number,
    o.status,
    o.created_at,
    o.total_amount,
    o.fulfilment_method,
    coalesce((
      select jsonb_agg(item - 'artworkFiles')
      from jsonb_array_elements(case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end) item
    ), '[]'::jsonb)
  from public.print_orders o
  where auth.uid() is not null
    and coalesce(auth.jwt() ->> 'email_verified', 'false') = 'true'
    and lower(o.customer_email) = lower(coalesce(auth.jwt() ->> 'email',''))
  order by o.created_at desc
  limit 50;
$$;
revoke all on function public.list_my_print_orders() from public, anon;
grant execute on function public.list_my_print_orders() to authenticated;
