-- Add an affordable matatu parcel option without changing existing rider-distance pricing.
alter table public.print_orders
  drop constraint if exists print_orders_fulfilment_method_check;

alter table public.print_orders
  add constraint print_orders_fulfilment_method_check
  check (fulfilment_method in ('delivery','pickup','matatu'));

alter table public.print_orders
  add column if not exists matatu_destination text,
  add column if not exists matatu_route text,
  add column if not exists matatu_recipient text,
  add column if not exists matatu_recipient_phone text;

comment on column public.print_orders.matatu_destination is 'Customer-selected destination town or area for matatu parcel delivery.';
comment on column public.print_orders.matatu_route is 'Preferred matatu route, sacco, terminus or parcel office; confirmed by Muchera before dispatch.';
comment on column public.print_orders.matatu_recipient is 'Name of the person collecting the matatu parcel.';
comment on column public.print_orders.matatu_recipient_phone is 'Phone number for the person collecting the matatu parcel.';
