-- MUCHERA ORIGIN: keep customer print-order history bound to the verified account ID.
-- Apply through the managed Supabase SQL workflow when provisioning a fresh environment.
-- Existing production environments that already use these definitions do not need a repeat run.
-- Historical/guest orders intentionally keep customer_user_id NULL; do not backfill by email.

ALTER TABLE public.print_orders
  ADD COLUMN IF NOT EXISTS customer_user_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.print_orders'::regclass
      AND conname = 'print_orders_customer_user_id_fkey'
  ) THEN
    ALTER TABLE public.print_orders
      ADD CONSTRAINT print_orders_customer_user_id_fkey
      FOREIGN KEY (customer_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS print_orders_customer_user_created_idx
  ON public.print_orders (customer_user_id, created_at DESC)
  WHERE customer_user_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.search_my_print_orders(p_term text)
RETURNS TABLE(
  order_id uuid,
  order_number text,
  status text,
  created_at timestamptz,
  total_amount numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT o.id, o.order_number, o.status, o.created_at, o.total_amount
  FROM public.print_orders o
  WHERE auth.uid() IS NOT NULL
    AND o.customer_user_id = auth.uid()
    AND length(trim(coalesce(p_term, ''))) >= 2
    AND o.order_number ILIKE '%' || left(trim(p_term), 60) || '%'
  ORDER BY o.created_at DESC
  LIMIT 8;
$$;

CREATE OR REPLACE FUNCTION public.list_my_print_orders()
RETURNS TABLE(
  order_id uuid,
  order_number text,
  status text,
  created_at timestamptz,
  total_amount numeric,
  fulfilment_method text,
  items jsonb
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    o.id,
    o.order_number,
    o.status,
    o.created_at,
    o.total_amount,
    o.fulfilment_method,
    coalesce((
      SELECT jsonb_agg(item - 'artworkFiles')
      FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END
      ) item
    ), '[]'::jsonb)
  FROM public.print_orders o
  WHERE auth.uid() IS NOT NULL
    AND o.customer_user_id = auth.uid()
  ORDER BY o.created_at DESC
  LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.list_my_print_orders() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_print_orders() TO authenticated;
REVOKE ALL ON FUNCTION public.search_my_print_orders(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_my_print_orders(text) TO authenticated;

-- Verification: both functions must bind rows to auth.uid(), and anon must not execute them.
SELECT
  has_function_privilege('anon', 'public.list_my_print_orders()', 'EXECUTE') AS anon_can_list,
  has_function_privilege('authenticated', 'public.list_my_print_orders()', 'EXECUTE') AS authenticated_can_list,
  has_function_privilege('anon', 'public.search_my_print_orders(text)', 'EXECUTE') AS anon_can_search,
  has_function_privilege('authenticated', 'public.search_my_print_orders(text)', 'EXECUTE') AS authenticated_can_search;

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'print_orders'
  AND column_name = 'customer_user_id';
