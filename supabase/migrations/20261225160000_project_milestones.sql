-- Structured project milestones with studio-only management and client visibility.

begin;

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date date,
  status text not null default 'planned'
    check (status in ('planned', 'in_progress', 'completed')),
  sort_order integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_milestones_title_length check (char_length(btrim(title)) between 3 and 140),
  constraint project_milestones_description_length check (char_length(description) <= 2000)
);

create index if not exists project_milestones_project_sort_idx
  on public.project_milestones(project_id, sort_order, created_at);

alter table public.project_milestones enable row level security;
revoke all on public.project_milestones from anon, authenticated;
grant select, insert, update, delete on public.project_milestones to authenticated;
grant all on public.project_milestones to service_role;

drop policy if exists "Project members read milestones" on public.project_milestones;
create policy "Project members read milestones"
  on public.project_milestones for select to authenticated
  using (
    exists (
      select 1 from public.client_projects p
      where p.id = project_id
        and (p.user_id = auth.uid() or public.has_role(auth.uid(), 'admin'))
    )
  );

drop policy if exists "Studio admins manage project milestones" on public.project_milestones;
create policy "Studio admins manage project milestones"
  on public.project_milestones for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.append_project_milestone_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.client_projects;
  v_actor uuid;
  v_event text;
  v_body text;
  v_notification_title text;
  v_notification_body text;
begin
  select * into v_project from public.client_projects where id = new.project_id;
  if not found then return new; end if;

  v_actor := coalesce(auth.uid(), new.created_by);

  if tg_op = 'INSERT' then
    v_event := 'milestone_created';
    v_body := 'Project milestone added: ' || new.title || '.';
    v_notification_title := 'New project milestone';
    v_notification_body := 'Muchera added "' || new.title || '" to your project.';
  else
    if new.title is not distinct from old.title
       and new.description is not distinct from old.description
       and new.due_date is not distinct from old.due_date
       and new.status is not distinct from old.status
       and new.sort_order is not distinct from old.sort_order then
      return new;
    end if;
    v_event := case when new.status = 'completed' and old.status <> 'completed' then 'milestone_completed' else 'milestone_updated' end;
    v_body := case when v_event = 'milestone_completed'
      then 'Milestone completed: ' || new.title || '.'
      else 'Milestone updated: ' || new.title || ' · ' || replace(new.status, '_', ' ') || '.' end;
    v_notification_title := case when v_event = 'milestone_completed' then 'Project milestone completed' else 'Project milestone updated' end;
    v_notification_body := case when v_event = 'milestone_completed'
      then 'Muchera marked "' || new.title || '" as completed.'
      else 'Muchera updated "' || new.title || '" to ' || replace(new.status, '_', ' ') || '.' end;
  end if;

  insert into public.project_messages(project_id, sender_id, body, kind, metadata)
  values (
    new.project_id,
    v_actor,
    v_body,
    'event',
    jsonb_build_object(
      'event_type', v_event,
      'milestone_id', new.id,
      'milestone_title', new.title,
      'milestone_status', new.status,
      'due_date', new.due_date
    )
  );

  if v_project.user_id is not null then
    perform public.create_user_notification(
      v_project.user_id,
      v_notification_title,
      v_notification_body,
      '/projects/' || v_project.id::text,
      'milestone',
      new.id
    );
  end if;

  return new;
end;
$$;

revoke all on function public.append_project_milestone_activity() from public, anon, authenticated;

drop trigger if exists append_project_milestone_activity on public.project_milestones;
create trigger append_project_milestone_activity
after insert or update on public.project_milestones
for each row execute function public.append_project_milestone_activity();

commit;
