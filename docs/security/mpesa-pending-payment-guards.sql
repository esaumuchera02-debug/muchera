-- MUCHERA ORIGIN: prevent concurrent duplicate pending M-PESA prompts.
-- Run in the production Supabase SQL Editor after checking the duplicate preflight below.
-- Do not delete duplicate payment rows. Reconcile each with Safaricom first.

-- Preflight: these result sets must be empty before the unique indexes are created.
SELECT order_id, count(*) AS pending_count
FROM public.print_order_payments
WHERE status = 'pending'
GROUP BY order_id HAVING count(*) > 1;

SELECT quote_id, payment_type, count(*) AS pending_count
FROM public.project_payments
WHERE status = 'pending'
GROUP BY quote_id, payment_type HAVING count(*) > 1;

SELECT phone, count(*) AS pending_count
FROM public.custom_offer_sale_payments
WHERE status = 'pending'
GROUP BY phone HAVING count(*) > 1;

DO $$
DECLARE duplicate_summary text;
BEGIN
  SELECT string_agg(table_name || ': ' || duplicate_key || ' (' || pending_count || ' pending rows)', '; ')
  INTO duplicate_summary
  FROM (
    SELECT 'print_order_payments' AS table_name, order_id::text AS duplicate_key, count(*) AS pending_count
    FROM public.print_order_payments WHERE status = 'pending'
    GROUP BY order_id HAVING count(*) > 1
    UNION ALL
    SELECT 'project_payments', quote_id::text || '/' || payment_type::text, count(*)
    FROM public.project_payments WHERE status = 'pending'
    GROUP BY quote_id, payment_type HAVING count(*) > 1
    UNION ALL
    SELECT 'custom_offer_sale_payments', phone, count(*)
    FROM public.custom_offer_sale_payments WHERE status = 'pending'
    GROUP BY phone HAVING count(*) > 1
  ) duplicates;

  IF duplicate_summary IS NOT NULL THEN
    RAISE EXCEPTION 'Pending M-PESA duplicates must be reconciled with Safaricom before applying guards: %', duplicate_summary;
  END IF;
END $$;

-- Atomic database-level protection closes the race between an application pre-check and insert.
CREATE UNIQUE INDEX IF NOT EXISTS print_order_payments_one_pending_per_order_idx
  ON public.print_order_payments (order_id) WHERE status = 'pending';

CREATE UNIQUE INDEX IF NOT EXISTS project_payments_one_pending_per_stage_idx
  ON public.project_payments (quote_id, payment_type) WHERE status = 'pending';

-- Quick custom-offer sales use a single STK phone per pending prompt.
CREATE UNIQUE INDEX IF NOT EXISTS custom_offer_sale_payments_one_pending_per_phone_idx
  ON public.custom_offer_sale_payments (phone) WHERE status = 'pending';

SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
    'print_order_payments_one_pending_per_order_idx',
    'project_payments_one_pending_per_stage_idx',
    'custom_offer_sale_payments_one_pending_per_phone_idx'
  )
ORDER BY indexname;
