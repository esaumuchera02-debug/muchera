-- Allow participants to change their own reaction on an accessible project message.
-- The existing UI updates a user's reaction when they choose a different emoji.
begin;

grant update on public.project_message_reactions to authenticated;

drop policy if exists "Users update own message reactions" on public.project_message_reactions;
create policy "Users update own message reactions"
  on public.project_message_reactions
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.project_messages m
      join public.client_projects p on p.id = m.project_id
      where m.id = project_message_reactions.message_id
        and m.project_id = project_message_reactions.project_id
        and m.kind = 'text'
        and m.body <> ''
        and (
          p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role)
        )
    )
  )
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
        and (
          p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role)
        )
    )
  );

commit;
