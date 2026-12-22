-- MUCHERA ORIGIN: persistent, atomic print-artwork upload quota
-- Run once in the Supabase SQL Editor. This is documentation SQL, not a
-- repository migration: the repository's AGENTS.md reserves schema changes
-- for the managed database workflow.
--
-- Policy enforced by the server:
--   * 20 files per verified customer account in a rolling 24-hour window
--   * 10 files per guest network identifier in the same window
--   * 100 MiB total reserved upload bytes per identifier in the same window
--   * 50 MiB maximum per file (also checked by the server)
-- Both account and guest identifiers are HMAC-SHA256 hashed with the
-- server's service-role key; raw user IDs and client IP addresses are never stored.

CREATE TABLE IF NOT EXISTS public.print_artwork_upload_quotas (
  identifier_hash text PRIMARY KEY
    CHECK (identifier_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  file_count integer NOT NULL DEFAULT 0 CHECK (file_count >= 0),
  total_bytes bigint NOT NULL DEFAULT 0 CHECK (total_bytes >= 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

REVOKE ALL ON TABLE public.print_artwork_upload_quotas
  FROM PUBLIC, anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.reserve_print_artwork_upload(text, bigint);

CREATE OR REPLACE FUNCTION public.reserve_print_artwork_upload(
  p_identifier_hash text,
  p_file_bytes bigint,
  p_file_limit integer
)
RETURNS TABLE (
  allowed boolean,
  files_used integer,
  bytes_used bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_started_at timestamptz;
  v_file_count integer;
  v_total_bytes bigint;
BEGIN
  IF p_identifier_hash IS NULL
     OR p_identifier_hash !~ '^[0-9a-f]{64}$'
     OR p_file_bytes IS NULL
     OR p_file_bytes < 1
     OR p_file_bytes > 52428800
     OR p_file_limit IS NULL
     OR p_file_limit NOT IN (10, 20) THEN
    RAISE EXCEPTION 'Invalid artwork upload reservation'
      USING ERRCODE = '22023';
  END IF;

  -- Serialize reservations for the same pseudonymous IP identifier,
  -- including the first insert, so concurrent requests cannot overrun caps.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_identifier_hash, 0));

  INSERT INTO public.print_artwork_upload_quotas (identifier_hash)
  VALUES (p_identifier_hash)
  ON CONFLICT (identifier_hash) DO NOTHING;

  SELECT q.window_started_at, q.file_count, q.total_bytes
    INTO v_started_at, v_file_count, v_total_bytes
  FROM public.print_artwork_upload_quotas AS q
  WHERE q.identifier_hash = p_identifier_hash
  FOR UPDATE;

  IF v_started_at <= v_now - interval '24 hours' THEN
    v_started_at := v_now;
    v_file_count := 0;
    v_total_bytes := 0;
  END IF;

  IF v_file_count + 1 > p_file_limit
     OR v_total_bytes + p_file_bytes > 104857600 THEN
    RETURN QUERY SELECT false, v_file_count, v_total_bytes;
    RETURN;
  END IF;

  v_file_count := v_file_count + 1;
  v_total_bytes := v_total_bytes + p_file_bytes;

  UPDATE public.print_artwork_upload_quotas AS q
  SET window_started_at = v_started_at,
      file_count = v_file_count,
      total_bytes = v_total_bytes,
      updated_at = v_now
  WHERE q.identifier_hash = p_identifier_hash;

  RETURN QUERY SELECT true, v_file_count, v_total_bytes;
END;
$function$;

REVOKE ALL ON FUNCTION public.reserve_print_artwork_upload(text, bigint, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_print_artwork_upload(text, bigint, integer)
  TO service_role;

-- Optional periodic housekeeping: run monthly if pg_cron is not configured.
DELETE FROM public.print_artwork_upload_quotas
WHERE updated_at < clock_timestamp() - interval '30 days';

-- Verification: the function must be executable by service_role only.
SELECT
  has_function_privilege(
    'service_role',
    'public.reserve_print_artwork_upload(text,bigint,integer)',
    'EXECUTE'
  ) AS service_role_can_reserve,
  has_function_privilege(
    'authenticated',
    'public.reserve_print_artwork_upload(text,bigint,integer)',
    'EXECUTE'
  ) AS authenticated_cannot_reserve,
  has_function_privilege(
    'anon',
    'public.reserve_print_artwork_upload(text,bigint,integer)',
    'EXECUTE'
  ) AS anon_cannot_reserve;
