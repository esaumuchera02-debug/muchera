# PayPal checkout rollout

This rollout adds PayPal checkout for the three customer payment flows while retaining the existing M-PESA ledgers and settlement paths:

- Online print orders
- Public custom offers
- Accepted project invoices

## Currency policy

The customer-facing quote remains denominated in KES. At the moment a PayPal session is created, the server fetches a KES-to-USD reference rate and stores all three values on the session:

- Original amount in KES
- Exchange rate used (USD per KES)
- Final PayPal amount in USD, rounded to two decimal places

The displayed USD amount must be calculated on the server and treated as immutable for that session. The customer must see both the KES source amount and USD charge before leaving for PayPal. A new session may use a refreshed rate; an existing session must never be repriced.

Do not silently add a conversion markup. If a conversion buffer or fee is later required, disclose it as a separate line item and obtain approval before enabling it.

## Database

Apply `supabase/migrations/20261226100000_paypal_checkout_sessions.sql` through the repository's normal migration deployment process. Do not run an ad-hoc DDL query against the live database; this repository tracks schema changes in migrations.

The migration creates:
- `paypal_payment_sessions`: one immutable KES/USD price snapshot and provider identifiers per checkout attempt.
- `paypal_webhook_events`: an idempotency ledger for PayPal webhook event IDs.

Both tables deny browser writes. The service-role server client is the only writer. Studio admins can read session summaries; webhook records remain server-only.

## Required server secrets

Add these to the project's server-side secret manager (never to GitHub, client-side environment variables, or chat):

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV=sandbox` initially; switch to `live` only after sandbox verification.
- `PAYPAL_WEBHOOK_ID` after registering the deployed webhook URL in PayPal.

The PayPal REST app must have checkout/order permissions. Register the webhook endpoint at:

`https://muchera.co.ke/api/public/paypal/webhook`

Subscribe to at least `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.DENIED`, and `PAYMENT.CAPTURE.REFUNDED`. The webhook handler must verify each signature with PayPal's verification API before trusting the event. Browser redirects are not proof of payment.

## Settlement rules

- The server creates the PayPal order using the stored USD amount and a unique request ID.
- The server captures only the matching, unexpired order after buyer approval.
- The capture response is validated against the stored PayPal order, USD amount and currency.
- A verified capture is applied exactly once to the matching source order/offer/invoice.
- Webhooks are signature-verified and idempotent by PayPal event ID and capture ID.
- Failed, cancelled, expired and refunded states must never be shown as paid.
- No card PAN, CVV or bank details are stored by Muchera. Card entry remains on PayPal-hosted checkout.
- Refunds are recorded separately; they must not rewrite or delete the original immutable payment record.

## Important integration boundary

The existing print, custom-offer and project payment records have different required fields and settlement rules. Do not create fake M-PESA receipt numbers or placeholder phone numbers for PayPal. PayPal settlement must use its own session ledger and update each source flow through explicit, idempotent server-side settlement functions.

## Go-live checklist

1. Link the PayPal account to the correct Muchera project in the provider/project integration settings.
2. Add the server secrets listed above using the secure secrets UI.
3. Apply the tracked SQL migration.
4. Deploy the server endpoints and register the webhook URL.
5. Complete sandbox tests for approval, cancellation, denial, duplicate capture, duplicate webhook, mismatched amount/currency, expiry and refund.
6. Verify that each of the three flows updates its existing order/invoice status and receipt history exactly once.
7. Only then switch `PAYPAL_ENV` to `live` and perform a small controlled live payment.

No live payment should be enabled until the PayPal account, webhook and production secrets are verified.
