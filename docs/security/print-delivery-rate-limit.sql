-- MUCHERA ORIGIN: atomic public delivery quote rate limit
-- Run once in Supabase SQL Editor before deploying the matching server code.
-- The client identifier is HMAC-SHA256 hashed with the server-only service-role
-- key; raw IP addresses are never stored.

CREATE TABLE IF NOT EXISTS public.print_delivery_rate_limits (
  client_key text PRIMARY KEY CHECK (client_key ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

REVOKE ALL ON TABLE public.print_delivery_rate_limits
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.consume_print_delivery_rate_limit(p_client_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_count integer;
  v_started_at timestamptz;
BEGIN
  IF p_client_key IS NULL OR p_client_key !~ '^[0-9a-f]{64}$' THEN
    RETURN false;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_client_key, 0));

  INSERT INTO public.print_delivery_rate_limits (client_key)
  VALUES (p_client_key)
  ON CONFLICT (client_key) DO NOTHING;

  SELECT window_started_at, request_count
    INTO v_started_at, v_count
  FROM public.print_delivery_rate_limits
  WHERE client_key = p_client_key
  FOR UPDATE;

  IF v_started_at <= v_now - interval '60 seconds' THEN
    v_started_at := v_now;
    v_count := 0;
  END IF;

  IF v_count >= 8 THEN
    RETURN false;
  END IF;

  UPDATE public.print_delivery_rate_limits
  SET window_started_at = v_started_at,
      request_count = v_count + 1,
      updated_at = v_now
  WHERE client_key = p_client_key;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_print_delivery_rate_limit(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_print_delivery_rate_limit(text)
  TO service_role;

-- Optional monthly housekeeping.
DELETE FROM public.print_delivery_rate_limits
WHERE updated_at < clock_timestamp() - interval '30 days';

-- Verification: service_role=true, authenticated=false, anon=false.
SELECT
  has_function_privilege('service_role', 'public.consume_print_delivery_rate_limit(text)', 'EXECUTE') AS service_role_can_consume,
  has_function_privilege('authenticated', 'public.consume_print_delivery_rate_limit(text)', 'EXECUTE') AS authenticated_cannot_consume,
  has_function_privilege('anon', 'public.consume_print_delivery_rate_limit(text)', 'EXECUTE') AS anon_cannot_consume;
