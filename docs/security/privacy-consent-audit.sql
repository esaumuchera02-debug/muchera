-- MUCHERA ORIGIN: required consent audit evidence
-- Run once in Supabase SQL Editor before deploying the matching application code.
-- Historical rows remain NULL: do not invent consent timestamps for past orders.

ALTER TABLE public.print_orders
  ADD COLUMN IF NOT EXISTS privacy_acknowledged_at timestamptz,
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS age_or_guardian_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS privacy_notice_version text,
  ADD COLUMN IF NOT EXISTS terms_version text;

ALTER TABLE public.service_enquiries
  ADD COLUMN IF NOT EXISTS privacy_acknowledged_at timestamptz,
  ADD COLUMN IF NOT EXISTS age_or_guardian_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS privacy_notice_version text;

COMMENT ON COLUMN public.print_orders.age_or_guardian_confirmed_at IS
  'Timestamp of customer self-attestation; not independent age or guardian verification.';
COMMENT ON COLUMN public.service_enquiries.age_or_guardian_confirmed_at IS
  'Timestamp of customer self-attestation; not independent age or guardian verification.';

-- Verify all audit fields exist.
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'print_orders' AND column_name IN ('privacy_acknowledged_at','terms_accepted_at','age_or_guardian_confirmed_at','privacy_notice_version','terms_version'))
    OR
    (table_name = 'service_enquiries' AND column_name IN ('privacy_acknowledged_at','age_or_guardian_confirmed_at','privacy_notice_version'))
  )
ORDER BY table_name, ordinal_position;
