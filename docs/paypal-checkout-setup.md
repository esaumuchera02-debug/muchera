# PayPal checkout rollout

PayPal checkout supports three customer payment flows while retaining the existing M-PESA ledgers and settlement paths:

- Online print orders
- Public custom offers
- Accepted project invoices

## Currency policy

The customer-facing quote remains denominated in KES. When a PayPal session is created, the server fetches a KES-to-USD reference rate and stores:

- Original amount in KES
- Exchange rate used (USD per KES)
- Final PayPal amount in USD, rounded to two decimal places

The displayed USD amount is calculated on the server and is immutable for that session. The customer must see both the KES source amount and USD charge before leaving for PayPal. A new session may use a refreshed rate; an existing session must never be repriced.

Do not silently add a conversion markup. If a conversion buffer or fee is later required, disclose it as a separate line item and obtain approval before enabling it.

## Database migrations

The checkout schema and settlement logic are tracked in SQL migrations. Before applying anything, inspect the Supabase migration history and apply only migrations that are not already recorded. Apply pending migrations in timestamp order:

1. `supabase/migrations/20261226100000_paypal_checkout_sessions.sql` — PayPal session and webhook event ledgers.
2. `supabase/migrations/20261227100000_paypal_print_order_settlement.sql` — server-side print-order settlement.
3. `supabase/migrations/20261227110000_fix_paypal_print_settlement_idempotency.sql` — settlement replay and duplicate-capture safeguards.
4. `supabase/migrations/20261227120000_atomic_print_payment_reservations.sql` — serialize M-PESA and PayPal reservations on the print-order row.
5. `supabase/migrations/20261227130000_keep_paypal_reservation_until_terminal.sql` — keep a PayPal reservation until the provider confirms a terminal state.

Use the project's normal Supabase migration deployment process. Do not run ad-hoc DDL against the live database or reapply migrations already recorded as applied. The two latest reservation migrations replace the earlier reservation RPC definitions; keep their timestamp order.

The migrations create or update:
- `paypal_payment_sessions`: immutable KES/USD price snapshot and provider identifiers per checkout attempt.
- `paypal_webhook_events`: idempotency ledger for PayPal webhook event IDs.
- Service-role-only reservation and settlement RPCs for print orders.

Browser clients must not write payment ledgers or invoke privileged reservation/settlement RPCs. The service-role server client is the only writer for these operations.

## Required server secrets

Add these to the project's server-side secret manager (never to GitHub, client-side environment variables, or chat):

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV=sandbox` initially; switch to `live` only after sandbox verification.
- `PAYPAL_WEBHOOK_ID` matching the webhook registered in the same PayPal environment.

The PayPal REST app must have checkout/order permissions. Register the webhook endpoint at:

`https://muchera.co.ke/api/public/paypal/webhook`

Subscribe to the event types currently processed by the webhook:
- `CHECKOUT.ORDER.APPROVED`
- `CHECKOUT.ORDER.VOIDED`
- `PAYMENT.CAPTURE.COMPLETED`

The webhook handler verifies each signature with PayPal's verification API before trusting the event. Browser redirects are not proof of payment. Register the webhook separately in sandbox and live, and use the corresponding environment's webhook ID.

## Payment-method reservation and settlement rules

- The server creates the PayPal order using the stored USD amount and a deterministic request ID derived from the reserved session ID, so an interrupted create request can be safely retried.
- M-PESA and PayPal reservations serialize on the print-order database row. Only one payment method can hold an active reservation at a time.
- An M-PESA prompt already pending blocks PayPal creation and additional M-PESA prompts.
- A PayPal session in `created` or `approved` state remains reserved even after the local browser/session expiry. Local expiry is not proof that PayPal can no longer capture the order.
- Before allowing M-PESA fallback, the server queries PayPal. It releases the PayPal reservation only after PayPal confirms `VOIDED`; unknown states, provider errors and ambiguous responses fail closed.
- A verified PayPal capture is checked against the stored USD amount and currency, then applied through the idempotent settlement RPC.
- Duplicate webhook deliveries and repeated settlement attempts must not create duplicate payment ledger entries.
- Failed, cancelled, expired and refunded states must never be shown as paid.
- No card PAN, CVV or bank details are stored by Muchera. Card entry remains on PayPal-hosted checkout.
- Refunds are recorded separately; they must not rewrite or delete the original immutable payment record.

## Important integration boundary

The existing print, custom-offer and project payment records have different required fields and settlement rules. Do not create fake M-PESA receipt numbers or placeholder phone numbers for PayPal. PayPal settlement must use its own session ledger and update each source flow through explicit, idempotent server-side settlement functions.

## Go-live checklist

1. Confirm the production migration history and apply every pending migration above in timestamp order.
2. Add the production PayPal client ID and secret through the secure server-secrets interface; keep `PAYPAL_ENV=live` disabled until verification is complete.
3. Register the production webhook URL and confirm that `PAYPAL_WEBHOOK_ID` matches the registered live webhook.
4. Deploy the server endpoints and confirm the production app is using the intended Supabase project.
5. Complete sandbox tests for successful approval/capture, buyer cancellation and resume, provider-confirmed void, late capture, duplicate capture, duplicate webhook, mismatched amount/currency, provider timeout/retry, pending M-PESA prompt, and simultaneous M-PESA/PayPal attempts.
6. Verify that each of the three flows updates its existing order/invoice status and receipt history exactly once.
7. Only then switch `PAYPAL_ENV` to `live` and perform a small controlled live payment.

Do not enable live PayPal checkout until the production migrations, credentials, webhook subscription and sandbox scenarios have all been verified. A passing GitHub CI run validates the repository build and tests; it does not prove that production Supabase migrations or PayPal dashboard settings have been applied.
