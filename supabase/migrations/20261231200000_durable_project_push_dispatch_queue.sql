-- Durable outbox and scheduled retry for Muchera Connect browser push dispatch.
-- Requires Supabase pg_net, vault, and pg_cron extensions to be enabled.
begin;

create table if not exists public.project_push_dispatch_queue (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null unique references public.notifications(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  href text,
  status text not null default 'pending'
    check (status in ('pending','processing','sent','failed')),
  dispatch_attempt_count integer not null default 0
    check (dispatch_attempt_count between 0 and 8),
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists project_push_dispatch_due_idx
  on public.project_push_dispatch_queue(status, next_attempt_at, created_at)
  where status in ('pending','processing');

alter table public.project_push_dispatch_queue enable row level security;
revoke all on public.project_push_dispatch_queue from public, anon, authenticated;
grant all on public.project_push_dispatch_queue to service_role;

create or replace function public.enqueue_project_notification_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.project_push_dispatch_queue(notification_id, recipient_user_id, href)
  values (new.id, new.recipient_user_id, new.href)
  on conflict (notification_id) do nothing;
  return new;
end;
$$;

revoke all on function public.enqueue_project_notification_push() from public, anon, authenticated;

drop trigger if exists notifications_push_dispatch_trigger on public.notifications;
drop trigger if exists notifications_push_enqueue_trigger on public.notifications;
create trigger notifications_push_enqueue_trigger
after insert on public.notifications
for each row execute function public.enqueue_project_notification_push();

create or replace function public.claim_project_push_dispatches(p_limit integer default 25)
returns table (
  id uuid,
  notification_id uuid,
  recipient_user_id uuid,
  href text,
  dispatch_attempt_count integer
)
language plpgsql
security definer
set search_path = ''
as $
begin
  update public.project_push_dispatch_queue q
  set status = 'failed',
      locked_at = null,
      last_error = coalesce(q.last_error, 'Dispatch attempts exhausted'),
      updated_at = now()
  where q.dispatch_attempt_count >= 8
    and (
      q.status = 'pending'
      or (q.status = 'processing' and q.locked_at < now() - interval '2 minutes')
    );

  return query
  with candidates as (
    select q.id
    from public.project_push_dispatch_queue q
    where (
      (q.status = 'pending' and q.next_attempt_at <= now())
      or (q.status = 'processing' and q.locked_at < now() - interval '2 minutes')
    )
    and q.dispatch_attempt_count < 8
    order by q.next_attempt_at, q.created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 25), 100))
  )
  update public.project_push_dispatch_queue q
  set status = 'processing',
      dispatch_attempt_count = q.dispatch_attempt_count + 1,
      locked_at = now(),
      updated_at = now(),
      last_error = null
  from candidates c
  where q.id = c.id
  returning q.id, q.notification_id, q.recipient_user_id, q.href, q.dispatch_attempt_count;
end;
$$;

revoke all on function public.claim_project_push_dispatches(integer) from public, anon, authenticated;
grant execute on function public.claim_project_push_dispatches(integer) to service_role;

create or replace function public.complete_project_push_dispatch(
  p_dispatch_id uuid,
  p_sent integer,
  p_failed integer,
  p_expired integer,
  p_skipped integer,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.project_push_dispatch_queue q
  set status = case
        when greatest(coalesce(p_failed, 0), 0) = 0 then 'sent'
        when q.dispatch_attempt_count >= 8 then 'failed'
        else 'pending'
      end,
      next_attempt_at = case
        when greatest(coalesce(p_failed, 0), 0) = 0 then q.next_attempt_at
        else now() + make_interval(secs => (60 * power(2, least(greatest(q.dispatch_attempt_count - 1, 0), 5)))::integer)
      end,
      locked_at = null,
      last_error = case
        when greatest(coalesce(p_failed, 0), 0) = 0 then null
        else left(coalesce(nullif(p_error, ''), 'One or more device deliveries failed'), 500)
      end,
      sent_at = case when greatest(coalesce(p_failed, 0), 0) = 0 then now() else null end,
      updated_at = now()
  where q.id = p_dispatch_id
    and q.status = 'processing';
end;
$$;

revoke all on function public.complete_project_push_dispatch(uuid,integer,integer,integer,integer,text) from public, anon, authenticated;
grant execute on function public.complete_project_push_dispatch(uuid,integer,integer,integer,integer,text) to service_role;

-- pg_cron invokes this small dispatcher every minute. A lost HTTP request leaves
-- the row processing; claim_project_push_dispatches reclaims it after two minutes.
create or replace function public.dispatch_due_project_push_notifications()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_job record;
  v_count integer := 0;
begin
  if to_regclass('vault.decrypted_secrets') is null
     or to_regclass('net._http_response') is null then
    return 0;
  end if;

  select decrypted_secret into v_url
  from vault.decrypted_secrets
  where name = 'project_push_function_url'
  limit 1;

  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'project_push_dispatch_secret'
  limit 1;

  if coalesce(v_url, '') = '' or coalesce(v_secret, '') = '' then
    return 0;
  end if;

  for v_job in
    select * from public.claim_project_push_dispatches(25)
  loop
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-dispatch-secret', v_secret
      ),
      body := jsonb_build_object('dispatch_id', v_job.id)
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.dispatch_due_project_push_notifications() from public, anon, authenticated;

do $$
begin
  if to_regnamespace('cron') is not null
     and to_regclass('vault.decrypted_secrets') is not null
     and to_regclass('net._http_response') is not null then
    perform cron.unschedule('project-push-dispatch-every-minute')
    where exists (
      select 1 from cron.job where jobname = 'project-push-dispatch-every-minute'
    );
    perform cron.schedule(
      'project-push-dispatch-every-minute',
      '* * * * *',
      'select public.dispatch_due_project_push_notifications();'
    );
  else
    raise notice 'Project push outbox is installed but not scheduled. Enable pg_cron, pg_net and vault, then rerun this migration.';
  end if;
end;
$$;

commit;
