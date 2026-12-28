-- Persist per-user Starred, Archived and Muted state for each Muchera Connect conversation.
begin;

create table if not exists public.project_inbox_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.client_projects(id) on delete cascade,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  is_muted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_inbox_preferences_pkey primary key (user_id, project_id)
);

create index if not exists project_inbox_preferences_project_id_idx
  on public.project_inbox_preferences(project_id);

alter table public.project_inbox_preferences enable row level security;
alter table public.project_inbox_preferences replica identity full;

revoke all on public.project_inbox_preferences from anon, authenticated;
grant select, insert, update, delete on public.project_inbox_preferences to authenticated;

drop policy if exists "Users read own project inbox preferences" on public.project_inbox_preferences;
create policy "Users read own project inbox preferences"
  on public.project_inbox_preferences
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Users create own project inbox preferences" on public.project_inbox_preferences;
create policy "Users create own project inbox preferences"
  on public.project_inbox_preferences
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Users update own project inbox preferences" on public.project_inbox_preferences;
create policy "Users update own project inbox preferences"
  on public.project_inbox_preferences
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Users delete own project inbox preferences" on public.project_inbox_preferences;
create policy "Users delete own project inbox preferences"
  on public.project_inbox_preferences
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.client_projects p
      where p.id = project_inbox_preferences.project_id
        and (p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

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
