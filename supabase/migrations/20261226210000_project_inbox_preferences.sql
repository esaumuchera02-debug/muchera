-- Per-user Muchera Connect inbox preferences (favourites and archive).
begin;

create table if not exists public.project_inbox_preferences (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  is_muted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_inbox_preferences_user_project_unique unique (user_id, project_id)
);

create index if not exists project_inbox_preferences_user_favorite_idx
  on public.project_inbox_preferences(user_id, is_favorite) where is_favorite;
create index if not exists project_inbox_preferences_user_archived_idx
  on public.project_inbox_preferences(user_id, is_archived) where is_archived;

alter table public.project_inbox_preferences enable row level security;
alter table public.project_inbox_preferences replica identity full;
revoke all on public.project_inbox_preferences from anon, authenticated;
grant select, insert, update on public.project_inbox_preferences to authenticated;

drop policy if exists "Users read own project inbox preferences" on public.project_inbox_preferences;
create policy "Users read own project inbox preferences"
  on public.project_inbox_preferences for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Users create own project inbox preferences" on public.project_inbox_preferences;
create policy "Users create own project inbox preferences"
  on public.project_inbox_preferences for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Users update own project inbox preferences" on public.project_inbox_preferences;
create policy "Users update own project inbox preferences"
  on public.project_inbox_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

create or replace function public.set_project_inbox_preference_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists project_inbox_preferences_updated_at on public.project_inbox_preferences;
create trigger project_inbox_preferences_updated_at
before update on public.project_inbox_preferences
for each row execute function public.set_project_inbox_preference_updated_at();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'project_inbox_preferences'
  ) then
    alter publication supabase_realtime add table public.project_inbox_preferences;
  end if;
end $$;

commit;
