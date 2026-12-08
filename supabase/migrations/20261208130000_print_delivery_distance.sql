-- Store the Google Maps driving distance used to calculate the online print delivery fee.
alter table public.print_orders
  add column if not exists delivery_distance_km numeric(8,1)
  check (delivery_distance_km is null or delivery_distance_km > 0);
