CREATE OR REPLACE FUNCTION public.settle_print_order_payment(p_payment_id uuid, p_checkout_request_id text, p_merchant_request_id text, p_amount numeric, p_phone text, p_result_code text, p_mpesa_receipt text DEFAULT NULL::text, p_result_description text DEFAULT 'Payment confirmed by Safaricom'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_payment public.print_order_payments%ROWTYPE;
  v_order public.print_orders%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  -- Only trusted server-side code using the service role may settle.
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Not authorized to settle payments';
  END IF;

  IF p_result_code IS DISTINCT FROM '0' THEN
    RAISE EXCEPTION 'Safaricom has not confirmed successful payment';
  END IF;

  IF p_checkout_request_id IS NULL OR
     p_checkout_request_id = '' OR
     p_phone IS NULL OR
     p_amount IS NULL OR
     p_amount <= 0 THEN
    RAISE EXCEPTION 'Required payment verification fields are missing';
  END IF;

  -- Lock payment first, then its associated order.
  SELECT *
  INTO v_payment
  FROM public.print_order_payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record not found';
  END IF;

  IF v_payment.checkout_request_id IS DISTINCT FROM p_checkout_request_id THEN
    RAISE EXCEPTION 'CheckoutRequestID mismatch';
  END IF;

  IF p_merchant_request_id IS NOT NULL
     AND v_payment.merchant_request_id IS NOT NULL
     AND v_payment.merchant_request_id IS DISTINCT FROM p_merchant_request_id THEN
    RAISE EXCEPTION 'MerchantRequestID mismatch';
  END IF;

  IF v_payment.amount <> p_amount
     OR v_payment.phone <> p_phone THEN
    RAISE EXCEPTION 'Payment amount or phone mismatch';
  END IF;

  SELECT *
  INTO v_order
  FROM public.print_orders
  WHERE id = v_payment.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Associated print order not found';
  END IF;

  IF v_order.total_amount <> p_amount
     OR v_order.payment_phone IS DISTINCT FROM p_phone THEN
    RAISE EXCEPTION 'Payment does not match the saved print order';
  END IF;

  IF v_payment.status NOT IN ('pending', 'paid') THEN
    RAISE EXCEPTION 'Payment is not eligible for settlement';
  END IF;

  IF v_order.status IN ('cancelled') THEN
    RAISE EXCEPTION 'Cancelled order requires administrator review';
  END IF;

  -- Idempotency: a repeated verified confirmation must not duplicate settlement.
  IF v_payment.status = 'paid' THEN
    IF v_payment.mpesa_receipt IS NOT NULL
       AND p_mpesa_receipt IS NOT NULL
       AND v_payment.mpesa_receipt IS DISTINCT FROM p_mpesa_receipt THEN
      RAISE EXCEPTION 'Receipt mismatch on already settled payment';
    END IF;

    IF v_order.status IN ('awaiting_payment', 'payment_pending', 'payment_failed') THEN
      UPDATE public.print_orders
      SET status = 'paid',
          paid_at = COALESCE(paid_at, v_payment.paid_at, v_now),
          updated_at = v_now
      WHERE id = v_order.id;
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'already_settled', true,
      'payment_id', v_payment.id,
      'order_id', v_order.id
    );
  END IF;

  IF v_order.status NOT IN ('awaiting_payment', 'payment_pending', 'payment_failed') THEN
    RAISE EXCEPTION 'Order is not in a payable state';
  END IF;

  -- Both updates run in the same database transaction.
  UPDATE public.print_order_payments
  SET status = 'paid',
      mpesa_receipt = COALESCE(p_mpesa_receipt, mpesa_receipt),
      result_code = '0',
      result_description = LEFT(p_result_description, 500),
      paid_at = v_now,
      updated_at = v_now
  WHERE id = v_payment.id;

  UPDATE public.print_orders
  SET status = 'paid',
      paid_at = v_now,
      updated_at = v_now
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'success', true,
    'already_settled', false,
    'payment_id', v_payment.id,
    'order_id', v_order.id
  );
END;
$function$;
