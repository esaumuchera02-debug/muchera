-- Ensure Muchera Connect collaboration tables are included in Supabase Realtime.
-- The UI subscribes to these tables; publication membership is required for
-- postgres_changes events to reach authenticated workroom clients.
begin;

do $$
declare
  v_table text;
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication supabase_realtime does not exist';
  end if;

  foreach v_table in array array[
    'project_messages',
    'project_message_reads',
    'project_meetings',
    'project_files'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end;
$$;

-- DELETE events need the project_id filter column in the old row so the
-- project-scoped project_files subscription can be evaluated correctly.
alter table public.project_files replica identity full;
alter table public.project_meetings replica identity full;

commit;
