-- Close permissive-policy OR bypasses for project submissions and system events.
-- Client-created chat rows are plain text only; trusted SECURITY DEFINER
-- workflows and database triggers remain responsible for event/file messages.

begin;

drop policy if exists "Clients submit own projects" on public.client_projects;
drop policy if exists "Registered accounts submit project briefs" on public.client_projects;

create policy "Verified clients submit own projects"
  on public.client_projects
  for insert
  to authenticated
  with check (
    public.can_submit_client_request()
    and user_id = (select auth.uid())
    and status = 'submitted'
    and progress_note = ''
    and delivery_files = '[]'::jsonb
  );

drop policy if exists "Project members send messages" on public.project_messages;

create policy "Project members send text messages"
  on public.project_messages
  for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and kind = 'text'
    and metadata = '{}'::jsonb
    and exists (
      select 1
      from public.client_projects p
      where p.id = project_messages.project_id
        and (
          p.user_id = (select auth.uid())
          or public.has_role((select auth.uid()), 'admin'::app_role)
        )
    )
  );

commit;
