-- Record required privacy/terms acknowledgements and separate optional marketing permission.
-- Existing historical records remain nullable because no reliable timestamp/version exists.
alter table public.print_orders
  add column if not exists privacy_acknowledged_at timestamptz,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists age_or_guardian_confirmed_at timestamptz,
  add column if not exists privacy_notice_version text,
  add column if not exists terms_version text,
  add column if not exists offers_opt_in_at timestamptz,
  add column if not exists offers_opt_in_channels text[] not null default '{}';

alter table public.service_enquiries
  add column if not exists privacy_acknowledged_at timestamptz,
  add column if not exists age_or_guardian_confirmed_at timestamptz,
  add column if not exists privacy_notice_version text;

-- Older marketing flags pre-date explicit timestamped records in this implementation.
-- Suppress those legacy flags rather than treating them as proof of current permission.
update public.print_orders
set offers_opt_in = false
where offers_opt_in = true and offers_opt_in_at is null;

alter table public.print_orders
  drop constraint if exists print_orders_marketing_opt_in_record_check;
alter table public.print_orders
  add constraint print_orders_marketing_opt_in_record_check
  check (
    (offers_opt_in = false and offers_opt_in_at is null and cardinality(offers_opt_in_channels) = 0)
    or
    (offers_opt_in = true and offers_opt_in_at is not null and cardinality(offers_opt_in_channels) > 0)
  );

comment on column public.print_orders.privacy_acknowledged_at is 'Timestamp when the customer acknowledged the privacy notice at checkout.';
comment on column public.print_orders.terms_accepted_at is 'Timestamp when the customer accepted the website/order terms at checkout.';
comment on column public.print_orders.age_or_guardian_confirmed_at is 'Timestamp of customer self-attestation; not independent age or guardian verification.';
comment on column public.print_orders.offers_opt_in_at is 'Timestamp for separately selected optional promotional messaging permission.';
comment on column public.service_enquiries.age_or_guardian_confirmed_at is 'Timestamp of customer self-attestation; not independent age or guardian verification.';
