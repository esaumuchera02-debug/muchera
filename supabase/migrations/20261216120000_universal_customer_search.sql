-- Search only the signed-in user's print orders by order reference.
create or replace function public.search_my_print_orders(p_term text)
returns table(order_id uuid, order_number text, status text, created_at timestamptz, total_amount numeric)
language sql stable security definer set search_path = public
as $$
  select o.id, o.order_number, o.status, o.created_at, o.total_amount
  from public.print_orders o
  where auth.uid() is not null
    and coalesce(auth.jwt() ->> 'email_verified', 'false') = 'true'
    and lower(o.customer_email) = lower(coalesce(auth.jwt() ->> 'email',''))
    and length(trim(coalesce(p_term,''))) >= 2
    and o.order_number ilike '%' || left(trim(p_term),60) || '%'
  order by o.created_at desc
  limit 8;
$$;
revoke all on function public.search_my_print_orders(text) from public, anon;
grant execute on function public.search_my_print_orders(text) to authenticated;
