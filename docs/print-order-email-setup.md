# Transactional email for online print orders

Muchera uses the same transactional email architecture as the former Ngara Tech Hub site: React Email templates rendered on the server and sent through Lovable's managed email API using `@lovable.dev/email-js`.

## Existing sender configuration

The shared sender is configured in `src/lib/email-templates/send-email.ts`:

- Provider: Lovable managed email API
- Server secret: `LOVABLE_API_KEY`
- Optional send endpoint override: `LOVABLE_SEND_URL`
- Sender name: Muchera
- Sender address: `noreply@notify.muchera.co.ke`
- Verified sender domain: `notify.muchera.co.ke`

The `notify.muchera.co.ke` sender domain must be verified and enabled in Lovable email settings. Do not expose the API key through a `VITE_` variable or browser code.

Set `ADMIN_NOTIFICATION_EMAIL` in Lovable Cloud secrets to the inbox that should receive new print order alerts. If it is not set, the current fallback is `mucheramodani@outlook.com`.

## Online print order email events

- Order placed: customer receives an order confirmation; the studio inbox receives a new-order notification.
- M-Pesa payment verified: customer receives a payment receipt containing the order reference and Safaricom receipt number.
- Email sends use stable idempotency keys so callback retries do not intentionally send duplicate messages.
- Email delivery failures are logged server-side and do not reverse a saved order or verified payment.

Templates are registered in `src/lib/email-templates/registry.ts` and live in `src/lib/email-templates/print-order.tsx`. Template previews are available through the existing protected transactional preview endpoint.

## Production checklist

1. Confirm `LOVABLE_API_KEY` exists in Lovable Cloud secrets.
2. Confirm `notify.muchera.co.ke` is verified in Lovable's email setup.
3. Set `ADMIN_NOTIFICATION_EMAIL` to the correct Muchera order-notification inbox.
4. Send a test order with an inbox you control; confirm both the customer confirmation and admin alert arrive.
5. Complete a controlled M-Pesa test and confirm the payment receipt arrives only after the Safaricom STK query confirms payment.
6. Check spam/quarantine and provider suppression if an expected email does not arrive.

These are transactional order emails, not marketing campaigns. The checkout offers checkbox remains a separate marketing opt-in and should not be used to gate order confirmations or receipts.
