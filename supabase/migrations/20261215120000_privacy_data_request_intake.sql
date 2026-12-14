-- Private intake register for data-subject requests.
-- Public visitors can submit through the server function only; RLS denies direct table access.
create table if not exists public.privacy_data_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null check (request_type in ('access','correction','deletion','objection','restriction','withdrawal','other')),
  requester_name text not null check (char_length(requester_name) between 2 and 160),
  requester_email text not null check (char_length(requester_email) between 3 and 254),
  requester_phone text,
  record_reference text,
  request_details text not null check (char_length(request_details) between 10 and 2000),
  status text not null default 'received' check (status in ('received','identity_check','in_review','partially_completed','completed','declined')),
  identity_status text not null default 'not_verified' check (identity_status in ('not_verified','verification_requested','verified')),
  decision_notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists privacy_data_requests_email_created_idx
  on public.privacy_data_requests (requester_email, created_at desc);
create index if not exists privacy_data_requests_status_created_idx
  on public.privacy_data_requests (status, created_at desc);

alter table public.privacy_data_requests enable row level security;
revoke all on public.privacy_data_requests from anon, authenticated;
-- No client-facing policies are intentionally created. Server-side service-role
-- code is the only application write path; admins review requests in Supabase.
