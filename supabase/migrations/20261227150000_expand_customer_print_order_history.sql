-- Expand the authenticated customer's print-order history with safe item,
-- fulfilment and payment-summary fields for order receipts.
drop function if exists public.list_my_print_orders();

create function public.list_my_print_orders()
returns table(
  order_id uuid,
  order_number text,
  status text,
  created_at timestamptz,
  total_amount numeric,
  fulfilment_method text,
  items jsonb,
  turnaround text,
  delivery_address text,
  delivery_zone text,
  delivery_notes text,
  matatu_destination text,
  matatu_route text,
  matatu_recipient text,
  subtotal numeric,
  delivery_fee numeric,
  turnaround_fee numeric,
  discount_amount numeric,
  paid_at timestamptz,
  mpesa_receipt text
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    o.id,
    o.order_number,
    o.status,
    o.created_at,
    o.total_amount,
    o.fulfilment_method,
    coalesce((
      select jsonb_agg(item - 'artworkFiles' - 'artwork_files')
      from jsonb_array_elements(
        case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end
      ) item
    ), '[]'::jsonb),
    o.turnaround,
    o.delivery_address,
    o.delivery_zone,
    o.delivery_notes,
    o.matatu_destination,
    o.matatu_route,
    o.matatu_recipient,
    o.subtotal,
    o.delivery_fee,
    o.turnaround_fee,
    o.discount_amount,
    o.paid_at,
    (
      select p.mpesa_receipt
      from public.print_order_payments p
      where p.order_id = o.id
        and p.status = 'paid'
        and p.payment_method = 'mpesa'
        and p.mpesa_receipt is not null
      order by p.paid_at desc nulls last, p.created_at desc
      limit 1
    )
  from public.print_orders o
  where auth.uid() is not null
    and lower(o.customer_email) = lower(coalesce(auth.jwt() ->> 'email',''))
  order by o.created_at desc
  limit 50;
$$;

revoke all on function public.list_my_print_orders() from public, anon;
grant execute on function public.list_my_print_orders() to authenticated;

comment on function public.list_my_print_orders() is
  'Returns a limited, email-owned print-order history without private artwork storage paths.';
