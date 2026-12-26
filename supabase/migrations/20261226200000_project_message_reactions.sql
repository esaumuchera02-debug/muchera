-- Project-scoped reactions for text messages in Muchera Connect.
begin;

create table if not exists public.project_message_reactions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  message_id uuid not null references public.project_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null check (reaction in ('👍','❤️','😂','🎉','👀','🙏')),
  created_at timestamptz not null default now(),
  constraint project_message_reactions_unique unique (message_id, user_id, reaction)
);

create index if not exists project_message_reactions_project_message_idx
  on public.project_message_reactions(project_id, message_id, created_at);

alter table public.project_message_reactions enable row level security;
alter table public.project_message_reactions replica identity full;
revoke all on public.project_message_reactions from anon, authenticated;
grant select, insert, delete on public.project_message_reactions to authenticated;

drop policy if exists "Project members read message reactions" on public.project_message_reactions;
create policy "Project members read message reactions"
  on public.project_message_reactions for select to authenticated
  using (
    exists (
      select 1 from public.client_projects p
      where p.id = project_message_reactions.project_id
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Project members add own message reactions" on public.project_message_reactions;
create policy "Project members add own message reactions"
  on public.project_message_reactions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.project_messages m
      join public.client_projects p on p.id = m.project_id
      where m.id = project_message_reactions.message_id
        and m.project_id = project_message_reactions.project_id
        and m.kind = 'text'
        and m.body <> ''
        and (p.user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'::app_role))
    )
  );

drop policy if exists "Users remove own message reactions" on public.project_message_reactions;
create policy "Users remove own message reactions"
  on public.project_message_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'project_message_reactions'
  ) then
    alter publication supabase_realtime add table public.project_message_reactions;
  end if;
end $$;

commit;
