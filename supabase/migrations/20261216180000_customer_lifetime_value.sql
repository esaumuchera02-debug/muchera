-- Admin-only lifetime value based on verified payment records.
create or replace function public.admin_customer_lifetime_value()
returns table(
  customer_email text,
  total_collected numeric,
  payment_count bigint,
  first_paid_at timestamptz,
  last_paid_at timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(),'admin') then
    raise exception 'Studio admin access required';
  end if;
  return query
  with payments as (
    select lower(coalesce(p.contact_email,'')) as email, pp.amount::numeric as amount, coalesce(pp.paid_at,pp.created_at) as paid_at
      from public.project_payments pp join public.client_projects p on p.id=pp.project_id where pp.status='paid'
    union all
    select lower(o.customer_email), pp.amount::numeric, coalesce(pp.paid_at,pp.created_at)
      from public.print_order_payments pp join public.print_orders o on o.id=pp.order_id where pp.status='paid'
    union all
    select lower(o.client_email), pp.amount::numeric, coalesce(pp.paid_at,pp.created_at)
      from public.custom_offer_payments pp join public.custom_offers o on o.id=pp.offer_id where pp.status='paid'
    union all
    select lower(s.client_email), pp.amount::numeric, coalesce(pp.paid_at,pp.created_at)
      from public.custom_offer_sale_payments pp join public.custom_offer_sales s on s.id=pp.sale_id where pp.status='paid'
    union all
    select lower(s.client_email), s.amount_kes::numeric, coalesce(s.paid_at,s.created_at)
      from public.custom_offer_sales s where s.status='paid' and s.payment_method in ('cash','direct_till')
  )
  select payments.email, sum(payments.amount), count(*), min(payments.paid_at), max(payments.paid_at)
  from payments
  where payments.email <> ''
  group by payments.email
  order by sum(payments.amount) desc
  limit 100;
end;
$$;
revoke all on function public.admin_customer_lifetime_value() from public, anon;
grant execute on function public.admin_customer_lifetime_value() to authenticated;
