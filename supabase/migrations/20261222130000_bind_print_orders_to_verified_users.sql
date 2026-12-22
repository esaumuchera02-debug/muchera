-- Bind print-order history to the authenticated Supabase user, never an email claim.
alter table public.print_orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists print_orders_user_created_idx
  on public.print_orders(user_id, created_at desc)
  where user_id is not null;

-- Link legacy orders only when the matching Supabase account has a confirmed email.
update public.print_orders o
set user_id = u.id
from auth.users u
where o.user_id is null
  and u.email_confirmed_at is not null
  and lower(u.email) = lower(o.customer_email);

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
    and o.user_id = auth.uid()
  order by o.created_at desc
  limit 50;
$$;

revoke all on function public.list_my_print_orders() from public, anon;
grant execute on function public.list_my_print_orders() to authenticated;
