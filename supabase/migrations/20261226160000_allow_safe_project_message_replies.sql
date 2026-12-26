-- Preserve reply previews in normal chat while keeping client-created rows
-- limited to plain text messages. File and event messages remain trigger-owned.

begin;

drop policy if exists "Project members send text messages" on public.project_messages;

create policy "Project members send text messages"
  on public.project_messages
  for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and kind = 'text'
    and (
      metadata = '{}'::jsonb
      or (
        jsonb_typeof(metadata) = 'object'
        and metadata - 'reply_to' = '{}'::jsonb
        and jsonb_typeof(metadata -> 'reply_to') = 'object'
        and (metadata -> 'reply_to') ?& array['message_id','sender_id','body','created_at']
        and (metadata -> 'reply_to') - array['message_id','sender_id','body','created_at'] = '{}'::jsonb
        and jsonb_typeof(metadata -> 'reply_to' -> 'message_id') = 'string'
        and jsonb_typeof(metadata -> 'reply_to' -> 'sender_id') = 'string'
        and jsonb_typeof(metadata -> 'reply_to' -> 'body') = 'string'
        and jsonb_typeof(metadata -> 'reply_to' -> 'created_at') = 'string'
      )
    )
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
