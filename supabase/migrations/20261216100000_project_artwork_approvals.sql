-- Versioned artwork review and client approval workflow.
create table if not exists public.project_artwork_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  version integer not null check (version > 0),
  file_path text not null,
  file_name text not null check (length(file_name) between 1 and 180),
  status text not null default 'pending' check (status in ('pending','approved','changes_requested')),
  client_comment text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique(project_id, version),
  unique(project_id, file_path)
);
create index if not exists project_artwork_reviews_project_created_idx
  on public.project_artwork_reviews(project_id, created_at desc);
alter table public.project_artwork_reviews enable row level security;
revoke all on public.project_artwork_reviews from anon, authenticated;
grant select, insert, update on public.project_artwork_reviews to authenticated;
drop policy if exists "Project owners and studio read artwork reviews" on public.project_artwork_reviews;
create policy "Project owners and studio read artwork reviews" on public.project_artwork_reviews
  for select to authenticated using (
    exists (select 1 from public.client_projects p where p.id = project_id and p.user_id = auth.uid())
    or public.has_role(auth.uid(),'admin')
  );
drop policy if exists "Studio creates artwork reviews" on public.project_artwork_reviews;
create policy "Studio creates artwork reviews" on public.project_artwork_reviews
  for insert to authenticated with check (
    created_by = auth.uid() and public.has_role(auth.uid(),'admin')
    and exists (select 1 from public.client_projects p where p.id = project_id)
  );
drop policy if exists "Studio updates artwork reviews" on public.project_artwork_reviews;
create policy "Studio updates artwork reviews" on public.project_artwork_reviews
  for update to authenticated using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));

create or replace function public.respond_to_project_artwork(
  p_review_id uuid, p_status text, p_comment text default ''
) returns void language plpgsql security definer set search_path = public
as $$
declare v_project_id uuid; v_title text;
begin
  if p_status not in ('approved','changes_requested') then
    raise exception 'Invalid artwork review response';
  end if;
  if length(trim(coalesce(p_comment,''))) > 2000 then
    raise exception 'Comment is too long';
  end if;
  select r.project_id, p.title into v_project_id, v_title
  from public.project_artwork_reviews r
  join public.client_projects p on p.id = r.project_id
  where r.id = p_review_id and p.user_id = auth.uid() and r.status = 'pending';
  if v_project_id is null then raise exception 'Artwork review not found or already answered'; end if;
  update public.project_artwork_reviews
  set status = p_status, client_comment = nullif(trim(coalesce(p_comment,'')),''), reviewed_at = now()
  where id = p_review_id and status = 'pending';
end;
$$;
revoke all on function public.respond_to_project_artwork(uuid,text,text) from public, anon;
grant execute on function public.respond_to_project_artwork(uuid,text,text) to authenticated;

create or replace function public.notify_artwork_review_changes()
returns trigger language plpgsql security definer set search_path = public
as $$
declare v_project public.client_projects%rowtype;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;
  if tg_op = 'INSERT' then
    perform public.create_user_notification(v_project.user_id,
      'Artwork ready for your review',
      'Version ' || new.version || ' of ' || v_project.title || ' is ready. Approve it or request changes in your project workspace.',
      '/projects/' || v_project.id::text,'artwork',new.id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    perform public.create_user_notification(admin.user_id,
      case when new.status = 'approved' then 'Artwork approved' else 'Artwork changes requested' end,
      v_project.contact_name || ' has ' || replace(new.status,'_',' ') || ' version ' || new.version || ' of ' || v_project.title || '.',
      '/admin','artwork',new.id)
    from public.user_roles admin where admin.role = 'admin';
  end if;
  return new;
end;
$$;
drop trigger if exists project_artwork_review_notifications on public.project_artwork_reviews;
create trigger project_artwork_review_notifications
after insert or update of status on public.project_artwork_reviews
for each row execute function public.notify_artwork_review_changes();
