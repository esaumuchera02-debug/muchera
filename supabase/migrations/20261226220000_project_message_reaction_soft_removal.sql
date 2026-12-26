-- Use soft removal for reactions so removals are project-filterable in Realtime.
-- DELETE events cannot be safely filtered by project_id in Supabase Postgres Changes.
begin;

alter table public.project_message_reactions
  add column if not exists is_active boolean not null default true;

alter table public.project_message_reactions
  drop constraint if exists project_message_reactions_unique;

drop policy if exists "Project members read message reactions" on public.project_message_reactions;
create policy "Project members read active message reactions"
  on public.project_message_reactions for select to authenticated
  using (
    is_active
    and exists (
      select 1 from public.client_projects p
      where p.id = project_message_reactions.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

create unique index if not exists project_message_reactions_active_unique
  on public.project_message_reactions(message_id, user_id, reaction)
  where is_active;

revoke delete on public.project_message_reactions from authenticated;
grant update (is_active) on public.project_message_reactions to authenticated;

drop policy if exists "Users remove own message reactions" on public.project_message_reactions;
drop policy if exists "Users deactivate own message reactions" on public.project_message_reactions;
create policy "Users deactivate own message reactions"
  on public.project_message_reactions for update to authenticated
  using (
    user_id = (select auth.uid())
    and is_active
    and exists (
      select 1 from public.client_projects p
      where p.id = project_message_reactions.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  )
  with check (
    user_id = (select auth.uid())
    and is_active = false
    and exists (
      select 1 from public.client_projects p
      where p.id = project_message_reactions.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

commit;
