-- Supplier directory and cost ledger for tracked studio profitability.
create table if not exists public.studio_suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  category text not null default 'other' check (category in ('printing','materials','outsourcing','software','equipment','transport','other')),
  contact_name text,
  phone text,
  email text,
  notes text not null default '',
  is_active boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.studio_expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null check (length(trim(description)) between 3 and 240),
  category text not null check (category in ('printing','materials','outsourcing','software','equipment','transport','marketing','other')),
  amount_kes numeric(12,2) not null check (amount_kes > 0),
  incurred_on date not null default current_date,
  supplier_id uuid references public.studio_suppliers(id) on delete set null,
  project_id uuid references public.client_projects(id) on delete set null,
  print_order_id uuid references public.print_orders(id) on delete set null,
  receipt_path text,
  notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists studio_suppliers_active_idx on public.studio_suppliers(is_active,name);
create index if not exists studio_expenses_incurred_idx on public.studio_expenses(incurred_on desc);
create index if not exists studio_expenses_project_idx on public.studio_expenses(project_id);
create index if not exists studio_expenses_print_order_idx on public.studio_expenses(print_order_id);
alter table public.studio_suppliers enable row level security;
alter table public.studio_expenses enable row level security;
revoke all on public.studio_suppliers, public.studio_expenses from anon, authenticated;
grant select, insert, update, delete on public.studio_suppliers, public.studio_expenses to authenticated;
drop policy if exists "Studio admins manage suppliers" on public.studio_suppliers;
create policy "Studio admins manage suppliers" on public.studio_suppliers for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins manage expenses" on public.studio_expenses;
create policy "Studio admins manage expenses" on public.studio_expenses for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create or replace function public.set_studio_finance_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists studio_suppliers_updated_at on public.studio_suppliers;
create trigger studio_suppliers_updated_at before update on public.studio_suppliers
for each row execute function public.set_studio_finance_updated_at();
drop trigger if exists studio_expenses_updated_at on public.studio_expenses;
create trigger studio_expenses_updated_at before update on public.studio_expenses
for each row execute function public.set_studio_finance_updated_at();
