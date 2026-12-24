create table if not exists public.wrapped_themes (
  year integer primary key check (year between 2020 and 2100),
  theme jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'approved')),
  updated_at timestamptz not null default now()
);

alter table public.wrapped_themes enable row level security;

drop policy if exists "Admins manage Wrapped themes" on public.wrapped_themes;
create policy "Admins manage Wrapped themes"
  on public.wrapped_themes for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Public read approved Wrapped themes" on public.wrapped_themes;
create policy "Public read approved Wrapped themes"
  on public.wrapped_themes for select to anon, authenticated
  using (status = 'approved');

grant select on public.wrapped_themes to anon, authenticated;
grant insert, update, delete on public.wrapped_themes to authenticated;
