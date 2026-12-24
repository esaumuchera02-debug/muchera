CREATE OR REPLACE FUNCTION public.can_submit_client_request()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users AS account
    WHERE account.id = (SELECT auth.uid())
      AND account.is_anonymous IS FALSE
      AND account.email_confirmed_at IS NOT NULL
      AND length(btrim(coalesce(account.email, ''))) > 0
  );
$$;
REVOKE ALL ON FUNCTION public.can_submit_client_request() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_submit_client_request() TO authenticated;
CREATE POLICY "Registered accounts submit project briefs"
ON public.client_projects AS RESTRICTIVE
FOR INSERT TO authenticated
WITH CHECK ((SELECT public.can_submit_client_request()));
CREATE POLICY "Registered accounts submit support requests"
ON public.client_support_tickets AS RESTRICTIVE
FOR INSERT TO authenticated
WITH CHECK ((SELECT public.can_submit_client_request()));