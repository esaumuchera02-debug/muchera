-- Durable, deduplicated audit trail for browser push delivery.
begin;

create table if not exists public.project_push_delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  subscription_id uuid not null references public.project_push_subscriptions(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','sent','failed','expired')),
  attempt_count integer not null default 0 check (attempt_count between 0 and 3),
  last_status_code integer,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (notification_id, subscription_id)
);

create index if not exists project_push_delivery_retry_idx
  on public.project_push_delivery_attempts(status, updated_at)
  where status in ('pending','failed');

alter table public.project_push_delivery_attempts enable row level security;
revoke all on public.project_push_delivery_attempts from public, anon, authenticated;
grant all on public.project_push_delivery_attempts to service_role;

create or replace function public.claim_project_push_delivery(
  p_notification_id uuid,
  p_subscription_id uuid
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt integer;
begin
  insert into public.project_push_delivery_attempts (
    notification_id, subscription_id, status, attempt_count, updated_at
  ) values (p_notification_id, p_subscription_id, 'pending', 1, now())
  on conflict (notification_id, subscription_id) do update
    set status = 'pending',
        attempt_count = public.project_push_delivery_attempts.attempt_count + 1,
        updated_at = now()
    where (
      public.project_push_delivery_attempts.status = 'failed'
      and public.project_push_delivery_attempts.attempt_count < 3
    ) or (
      public.project_push_delivery_attempts.status = 'pending'
      and public.project_push_delivery_attempts.updated_at < now() - interval '2 minutes'
      and public.project_push_delivery_attempts.attempt_count < 3
    )
  returning attempt_count into v_attempt;

  return v_attempt;
end;
$$;

revoke all on function public.claim_project_push_delivery(uuid,uuid) from public, anon, authenticated;
grant execute on function public.claim_project_push_delivery(uuid,uuid) to service_role;

commit;
