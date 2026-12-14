-- Append-only evidence ledger for authorised retention reviews and disposal actions.
-- This records actions; it deliberately does not run destructive retention jobs.
create table if not exists public.data_retention_actions (
  id uuid primary key default gen_random_uuid(),
  data_category text not null check (char_length(data_category) between 2 and 100),
  source_system text not null check (char_length(source_system) between 2 and 100),
  record_reference text,
  action text not null check (action in (
    'reviewed_retained',
    'restricted',
    'anonymised',
    'deleted',
    'legal_hold_placed',
    'legal_hold_reviewed',
    'legal_hold_released',
    'vendor_deletion_requested',
    'vendor_deletion_confirmed'
  )),
  reason text not null check (char_length(trim(reason)) between 5 and 1000),
  next_review_at timestamptz,
  evidence_reference text check (evidence_reference is null or char_length(evidence_reference) <= 500),
  reviewed_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists data_retention_actions_category_created_idx
  on public.data_retention_actions (data_category, created_at desc);
create index if not exists data_retention_actions_review_due_idx
  on public.data_retention_actions (next_review_at)
  where next_review_at is not null;

alter table public.data_retention_actions enable row level security;
revoke all on public.data_retention_actions from anon, authenticated;
grant select, insert on public.data_retention_actions to authenticated;

drop policy if exists "Studio admins read retention actions" on public.data_retention_actions;
create policy "Studio admins read retention actions"
  on public.data_retention_actions for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Studio admins record retention actions" on public.data_retention_actions;
create policy "Studio admins record retention actions"
  on public.data_retention_actions for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') and reviewed_by = auth.uid());

-- No update/delete policies or grants: the ledger is append-only for studio users.
