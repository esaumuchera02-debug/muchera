-- One-time email verification codes for Privacy Centre identity checks.
-- Codes are never exposed to the client or stored in plaintext.
create table if not exists public.privacy_data_request_otps (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.privacy_data_requests(id) on delete cascade,
  code_hash text not null,
  code_salt text not null,
  expires_at timestamptz not null,
  resend_after timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists privacy_data_request_otps_expiry_idx
  on public.privacy_data_request_otps (expires_at);

alter table public.privacy_data_request_otps enable row level security;
revoke all on table public.privacy_data_request_otps from anon, authenticated;
grant all on table public.privacy_data_request_otps to service_role;

comment on table public.privacy_data_request_otps is
  'Server-only hashed one-time codes for verifying control of a privacy request email address.';
