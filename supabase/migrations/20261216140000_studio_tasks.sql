-- Private studio task board with due-date monitoring.
create table if not exists public.studio_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 3 and 160),
  description text not null default '' check (length(description) <= 3000),
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  project_id uuid references public.client_projects(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists studio_tasks_status_due_idx on public.studio_tasks(status,due_at);
create index if not exists studio_tasks_assigned_due_idx on public.studio_tasks(assigned_to,due_at);
alter table public.studio_tasks enable row level security;
revoke all on public.studio_tasks from anon, authenticated;
grant select, insert, update, delete on public.studio_tasks to authenticated;
drop policy if exists "Studio admins manage studio tasks" on public.studio_tasks;
create policy "Studio admins manage studio tasks" on public.studio_tasks
  for all to authenticated
  using (public.has_role(auth.uid(),'admin'))
  with check (public.has_role(auth.uid(),'admin'));
create or replace function public.set_studio_task_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists studio_tasks_updated_at on public.studio_tasks;
create trigger studio_tasks_updated_at before update on public.studio_tasks
for each row execute function public.set_studio_task_updated_at();
