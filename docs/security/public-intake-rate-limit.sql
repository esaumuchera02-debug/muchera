-- MUCHERA ORIGIN: atomic abuse controls for public service-enquiry and privacy-request forms.
-- Apply once through the managed Supabase SQL workflow before deploying matching server code.
-- Identifiers are HMAC-SHA256 values; raw visitor IP addresses are never stored.

CREATE TABLE IF NOT EXISTS public.public_intake_rate_limits (
  scope text NOT NULL CHECK (scope IN ('service_enquiry', 'privacy_data_request')),
  client_key text NOT NULL CHECK (client_key ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (scope, client_key)
);

ALTER TABLE public.public_intake_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.public_intake_rate_limits
  FROM PUBLIC, anon, authenticated, service_role;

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
  IF p_scope IS NULL OR p_scope NOT IN ('service_enquiry', 'privacy_data_request')
     OR p_client_key IS NULL OR p_client_key !~ '^[0-9a-f]{64}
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

DELETE FROM public.public_intake_rate_limits
WHERE updated_at < clock_timestamp() - interval '30 days';

-- Verification: service_role=true, authenticated=false, anon=false.
SELECT
  has_function_privilege('service_role', 'public.consume_public_intake_rate_limit(text,text,integer,integer)', 'EXECUTE') AS service_role_can_consume,
  has_function_privilege('authenticated', 'public.consume_public_intake_rate_limit(text,text,integer,integer)', 'EXECUTE') AS authenticated_cannot_consume,
  has_function_privilege('anon', 'public.consume_public_intake_rate_limit(text,text,integer,integer)', 'EXECUTE') AS anon_cannot_consume;

     OR p_max_requests IS NULL OR p_max_requests < 1 OR p_max_requests > 20
     OR p_window_seconds IS NULL OR p_window_seconds < 60 OR p_window_seconds > 86400 THEN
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

DELETE FROM public.public_intake_rate_limits
WHERE updated_at < clock_timestamp() - interval '30 days';

-- Verification: service_role=true, authenticated=false, anon=false.
SELECT
  has_function_privilege('service_role', 'public.consume_public_intake_rate_limit(text,text,integer,integer)', 'EXECUTE') AS service_role_can_consume,
  has_function_privilege('authenticated', 'public.consume_public_intake_rate_limit(text,text,integer,integer)', 'EXECUTE') AS authenticated_cannot_consume,
  has_function_privilege('anon', 'public.consume_public_intake_rate_limit(text,text,integer,integer)', 'EXECUTE') AS anon_cannot_consume;
