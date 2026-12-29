-- Admin-managed portfolio projects and public media.
create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'Client Work' check (category in ('Client Work','Personal Projects')),
  description text not null default '',
  overview text not null default '',
  image_url text,
  video_url text,
  alt text not null default '',
  period text,
  earnings text,
  rating numeric(2,1) check (rating is null or (rating >= 0 and rating <= 5)),
  review text,
  freelancer_response text,
  gallery jsonb not null default '[]'::jsonb,
  process jsonb not null default '[]'::jsonb,
  deliverables jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists portfolio_projects_public_order_idx
  on public.portfolio_projects (is_published, sort_order, created_at desc);
alter table public.portfolio_projects enable row level security;
revoke all on public.portfolio_projects from anon, authenticated;
grant select on public.portfolio_projects to anon, authenticated;
grant insert, update, delete on public.portfolio_projects to authenticated;
drop policy if exists "Public can view published portfolio projects" on public.portfolio_projects;
create policy "Public can view published portfolio projects"
  on public.portfolio_projects for select to anon, authenticated
  using (is_published or public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins insert portfolio projects" on public.portfolio_projects;
create policy "Studio admins insert portfolio projects"
  on public.portfolio_projects for insert to authenticated
  with check (public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins update portfolio projects" on public.portfolio_projects;
create policy "Studio admins update portfolio projects"
  on public.portfolio_projects for update to authenticated
  using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins delete portfolio projects" on public.portfolio_projects;
create policy "Studio admins delete portfolio projects"
  on public.portfolio_projects for delete to authenticated
  using (public.has_role(auth.uid(),'admin'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media','portfolio-media',true,524288000,array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = 524288000,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media" on storage.objects for select to anon, authenticated
  using (bucket_id = 'portfolio-media');
drop policy if exists "Studio admins upload portfolio media" on storage.objects;
create policy "Studio admins upload portfolio media" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-media' and public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins update portfolio media" on storage.objects;
create policy "Studio admins update portfolio media" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio-media' and public.has_role(auth.uid(),'admin'))
  with check (bucket_id = 'portfolio-media' and public.has_role(auth.uid(),'admin'));
drop policy if exists "Studio admins delete portfolio media" on storage.objects;
create policy "Studio admins delete portfolio media" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-media' and public.has_role(auth.uid(),'admin'));
