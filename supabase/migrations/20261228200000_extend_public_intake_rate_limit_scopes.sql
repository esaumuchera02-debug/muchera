-- Extend the atomic public intake limiter for the authenticated Privacy Centre OTP flow.
-- Keep the scope allowlist in both the table constraint and RPC validation in sync.

ALTER TABLE public.public_intake_rate_limits
  DROP CONSTRAINT IF EXISTS public_intake_rate_limits_scope_check;

ALTER TABLE public.public_intake_rate_limits
  ADD CONSTRAINT public_intake_rate_limits_scope_check
  CHECK (scope IN (
    'service_enquiry',
    'privacy_data_request',
    'privacy_data_request_status',
    'privacy_identity_otp'
  ));

CREATE OR REPLACE FUNCTION public.consume_public_intake_rate_limit(
  p_scope text,
  p_client_key text,
  p_max_requests integer,
  p_window_seconds integer
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_count integer;
  v_started_at timestamptz;
BEGIN
  IF p_scope IS NULL OR p_scope NOT IN (
       'service_enquiry',
       'privacy_data_request',
       'privacy_data_request_status',
       'privacy_identity_otp'
     )
     OR p_client_key IS NULL
     OR p_client_key !~ '^[0-9a-f]{64}$'
     OR p_max_requests IS NULL OR p_max_requests < 1 OR p_max_requests > 20
     OR p_window_seconds IS NULL OR p_window_seconds < 60 OR p_window_seconds > 86400
  THEN
    RETURN false;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_scope || ':' || p_client_key, 0));

  INSERT INTO public.public_intake_rate_limits (scope, client_key)
  VALUES (p_scope, p_client_key)
  ON CONFLICT (scope, client_key) DO NOTHING;

  SELECT window_started_at, request_count
    INTO v_started_at, v_count
  FROM public.public_intake_rate_limits
  WHERE scope = p_scope AND client_key = p_client_key
  FOR UPDATE;

  IF v_started_at <= v_now - make_interval(secs => p_window_seconds) THEN
    v_started_at := v_now;
    v_count := 0;
  END IF;

  IF v_count >= p_max_requests THEN
    RETURN false;
  END IF;

  UPDATE public.public_intake_rate_limits
  SET window_started_at = v_started_at,
      request_count = v_count + 1,
      updated_at = v_now
  WHERE scope = p_scope AND client_key = p_client_key;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_public_intake_rate_limit(text,text,integer,integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_public_intake_rate_limit(text,text,integer,integer)
  TO service_role;
