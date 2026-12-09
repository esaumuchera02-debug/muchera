alter table public.custom_offer_sales
  add column if not exists line_items jsonb not null default '[]'::jsonb;
