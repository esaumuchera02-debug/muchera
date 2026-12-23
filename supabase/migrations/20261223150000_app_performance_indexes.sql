-- Query indexes for online print-order history and payment reconciliation.
-- Existing primary/unique constraints and RLS policies remain unchanged.
create index if not exists print_orders_customer_email_created_at_idx
  on public.print_orders (lower(customer_email), created_at desc);
create index if not exists print_orders_customer_phone_created_at_idx
  on public.print_orders (customer_phone, created_at desc);
create index if not exists print_order_payments_order_status_created_at_idx
  on public.print_order_payments (order_id, status, created_at desc);
