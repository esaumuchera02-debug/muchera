# Online print orders and M-PESA STK Push

This feature adds website checkout for print services, private customer artwork uploads and M-PESA STK Push collection.

## Database deployment

Apply `supabase/migrations/20261208090000_online_print_orders.sql` to the Supabase project connected to Muchera before deploying this branch. It creates:

- `print_orders`: customer details, order items, fulfilment, artwork metadata, pricing and fulfilment status.
- `print_order_payments`: STK request tracking, verified M-PESA receipt and payment status.
- Private `print-artwork` storage bucket with a 50 MB per-file limit and supported artwork MIME types.

The migration enables RLS and grants authenticated admins read access only. All customer order creation, signed upload URL creation and payment writes are performed by server-side functions using the service-role client. Never expose the service-role key to the browser.

## M-PESA secrets

The online print checkout reuses the Daraja integration and secrets already used for direct-studio project payments. Confirm these exist in Lovable Cloud secrets:

- `MPESA_CONSUMER_KEY`
- `MPESA_CONSUMER_SECRET`
- `MPESA_SHORTCODE`
- `MPESA_PASSKEY`
- `MPESA_ENV=production` (or sandbox while testing)
- `MPESA_CALLBACK_URL=https://muchera.co.ke/api/mpesa/callback`
- `MPESA_TRANSACTION_TYPE`

Use `CustomerPayBillOnline` for a PayBill shortcode. For a Till / Buy Goods setup, Safaricom must have enabled STK Buy Goods for the shortcode; configure `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline` and `MPESA_TILL_NUMBER` to the actual Till number. Do not guess which transaction type applies; confirm it with Safaricom / the Daraja application configuration.

## Payment verification

1. Checkout creates a server-priced order and a pending payment attempt.
2. The server sends an STK Push to the supplied Kenyan mobile number.
3. Safaricom calls `/api/mpesa/callback`.
4. The callback matches the CheckoutRequestID and MerchantRequestID, queries Safaricom's STK status endpoint, and checks the callback amount, phone and receipt.
5. Only then does the database mark the payment and order as paid. The checkout polls the order status and displays confirmation.

An STK prompt being accepted or displayed is not proof of payment. If Safaricom's response is uncertain, do not retry until the attempt is reconciled.

## Artwork uploads

Customers can upload PDF, AI, PSD, JPG, PNG or TIFF files up to 50 MB from the print service page. Files are uploaded to the private bucket using short-lived signed upload tokens. The order stores the private object path and original filename; the bucket is not public.

## Before accepting customer payments

- Apply the migration and confirm the two tables and private bucket exist.
- Confirm the Daraja shortcode, transaction type and callback URL.
- Verify the callback endpoint is deployed and reachable over HTTPS.
- Run a controlled payment test with a phone you own and verify the order becomes paid only after the Safaricom callback.
- Check that artwork is visible to studio admins through a secure file-access workflow before using uploaded artwork in production.

## Pricing and scope

Checkout recalculates priced items on the server and blocks products whose current catalogue price requires a custom quote. The current checkout delivery amount (KES 400) and checkout turnaround surcharges (KES 500 / KES 1,500) are configured estimates; confirm zone-specific delivery charges and production capacity before going live. The eTIMS checkbox records a customer request only; it is not a KRA eTIMS API integration.
