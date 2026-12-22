-- MUCHERA ORIGIN: owner admin bootstrap must trust only confirmed email/password signup.
-- The original managed migration contains an older email-only trigger definition.
-- Apply this hardening through the managed Supabase SQL workflow on any newly provisioned environment.
-- Existing production was already patched and verified; this file preserves the approved definition.

CREATE OR REPLACE FUNCTION public.grant_owner_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(coalesce(NEW.email, '')) = 'mucheramodani@outlook.com'
     AND NEW.email_confirmed_at IS NOT NULL
     AND lower(coalesce(NEW.raw_app_meta_data ->> 'provider', '')) = 'email'
  THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_owner_confirmed ON auth.users;
CREATE TRIGGER on_owner_confirmed
AFTER INSERT OR UPDATE OF email, email_confirmed_at, raw_app_meta_data
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.grant_owner_admin();

-- Verification: inspect the deployed function/trigger and confirm the owner still has admin access.
SELECT pg_get_functiondef('public.grant_owner_admin()'::regprocedure) AS deployed_function;

SELECT
  lower(u.email) AS owner_email,
  lower(coalesce(u.raw_app_meta_data ->> 'provider', '')) AS provider,
  u.email_confirmed_at IS NOT NULL AS email_confirmed,
  EXISTS (
    SELECT 1 FROM public.user_roles r
    WHERE r.user_id = u.id AND r.role::text = 'admin'
  ) AS owner_admin_role_present
FROM auth.users u
WHERE lower(u.email) = 'mucheramodani@outlook.com';
