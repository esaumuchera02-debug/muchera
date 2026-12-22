-- MUCHERA ORIGIN: read-only live Supabase security inventory.
-- Run in the Supabase SQL Editor for the production project.
-- This script does not modify data, policies, grants, or schema.
-- Review every result set; empty results are not automatically proof of safety.

-- 1. Public tables without RLS, plus FORCE RLS status.
SELECT n.nspname AS schema_name, c.relname AS table_name,
       c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS force_rls
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
ORDER BY c.relname;

-- 2. RLS policies for public and storage schemas.
SELECT schemaname, tablename, policyname, permissive, roles, cmd,
       qual AS using_expression, with_check
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 3. Direct table/view privileges for PUBLIC and Supabase application roles.
SELECT n.nspname AS schema_name, c.relname AS object_name,
       CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END AS grantee,
       x.privilege_type, x.is_grantable
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN LATERAL aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) AS x
WHERE n.nspname IN ('public', 'storage')
  AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
  AND (x.grantee = 0 OR pg_get_userbyid(x.grantee) IN ('anon','authenticated','service_role'))
ORDER BY schema_name, object_name, grantee, x.privilege_type;

-- 4. SECURITY DEFINER functions and effective EXECUTE privileges.
-- Any unexpected anon execution or PUBLIC grant requires review.
SELECT n.nspname AS schema_name, p.proname AS function_name,
       pg_get_function_identity_arguments(p.oid) AS identity_arguments,
       p.proconfig AS function_settings,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute,
       has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_can_execute,
       p.proacl AS explicit_acl
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname IN ('public', 'storage') AND p.prosecdef
ORDER BY n.nspname, p.proname, identity_arguments;

-- 5. Storage bucket visibility and upload limits.
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets ORDER BY id;

-- 6. Storage object policies.
SELECT schemaname, tablename, policyname, permissive, roles, cmd,
       qual AS using_expression, with_check
FROM pg_policies WHERE schemaname = 'storage'
ORDER BY tablename, policyname;

-- 7. Security-relevant relation ownership and RLS state.
SELECT n.nspname AS schema_name, c.relname AS object_name,
       c.relkind AS object_kind, pg_get_userbyid(c.relowner) AS owner,
       c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS force_rls
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname IN ('public', 'storage')
  AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
ORDER BY n.nspname, c.relname;
