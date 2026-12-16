-- Signed-in customers can save and restore print configurations without retaining uploaded file tokens.
create table if not exists public.saved_print_carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (length(trim(name)) between 1 and 80),
  items jsonb not null check (
    jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) between 1 and 50
    and octet_length(items::text) <= 100000
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists saved_print_carts_user_updated_idx
  on public.saved_print_carts(user_id, updated_at desc);
alter table public.saved_print_carts enable row level security;
revoke all on public.saved_print_carts from anon, authenticated;
grant select, insert, update, delete on public.saved_print_carts to authenticated;
drop policy if exists "Customers manage their saved print carts" on public.saved_print_carts;
create policy "Customers manage their saved print carts" on public.saved_print_carts
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
