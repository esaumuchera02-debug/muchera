# Muchera security hardening rollout

This rollout ports the remaining security fixes onto the current Muchera Origin codebase. Apply the Supabase migrations before deploying the matching application code.

## Migration order

Apply the following files in timestamp order, after the earlier Muchera Connect and print-order migrations already present in the repository:

1. `20261225120000_project_quote_line_items.sql`
2. `20261225130000_project_meeting_activity_notifications.sql`
3. `20261225140000_project_meeting_reschedule.sql`
4. `20261225150000_project_voice_notes.sql`
5. `20261225160000_print_artwork_upload_reservations.sql`
6. `20261225170000_project_milestones.sql`
7. `20261225180000_harden_payment_receipts_and_project_events.sql`
8. `20261225190000_bind_print_discount_verification_sessions.sql`
9. `20261225200000_print_delivery_quote_cache.sql`
10. `20261226130000_harden_support_ticket_timestamps.sql`

The first six feature migrations are tracked in their respective Muchera Connect and print-order pull requests. This PR adds the final three security migrations.

## Server environment

Confirm these server-side variables are configured in the production environment:

- `SUPABASE_SERVICE_ROLE_KEY` — server-only Supabase access and keyed HMAC rate-limit/cache identifiers. Never expose it to the browser.
- `GOOGLE_MAPS_API_KEY` — server-side Google Routes delivery quotes.
- `ADMIN_NOTIFICATION_EMAIL` — recipient for new-project and client-message notifications.

The admin notification email is intentionally configured server-side rather than embedded in the email template. If it is absent, the project/message is still saved, but the email notification reports a configuration failure.

## Security changes

- Print discount verification is bound to a random per-session token and consumed once when an eligible order is created.
- Delivery quote requests are rate-limited by a keyed IP digest; delivery cache keys are keyed HMACs, not reversible plain hashes of customer addresses.
- Free Nairobi delivery is decided server-side from the destination coordinate returned by Google Routes, not the customer-entered zone label.
- Print artwork uploads require a short-lived reservation token that is consumed by the order transaction.
- M-PESA payment requests use the phone saved with the order/offer/project record; the browser cannot replace it when requesting an STK prompt.
- Confirmed M-PESA receipt numbers cannot be changed, and replayed print-order settlement callbacks cannot send duplicate receipts.
- Project chat event metadata no longer exposes M-PESA receipt numbers or private storage paths. File messages resolve their private file record by ID and project membership.
- Custom-offer receipt emails resolve the recipient and sale details from the persisted paid sale.
- Email matching uses escaped exact patterns rather than user-controlled wildcard matching.
- Support-ticket creation timestamps are assigned by a database trigger and cannot be backdated or rewritten by clients.
- Email-provider diagnostics log error types rather than raw provider messages that may contain customer contact details.

## Deployment and smoke tests

1. Apply migrations in order and confirm each succeeds.
2. Deploy the matching application build only after the migrations are present.
3. Confirm print artwork upload reservations are consumed once and an expired/reused token is rejected.
4. Verify discount code requests return the same generic response for eligible and ineligible addresses; verify the token cannot be reused after an order.
5. Confirm print delivery fee and free-delivery eligibility are recomputed on the server.
6. Confirm a browser cannot supply a different M-PESA phone when requesting a payment prompt.
7. Replay a successful M-PESA callback and confirm no duplicate receipt email or receipt mutation occurs.
8. Confirm project file messages contain `file_id` but no `storage_path`, `file_path` or receipt field.
9. Confirm client and studio accounts can play/download only files belonging to their own project.
10. Confirm admin notification emails use `ADMIN_NOTIFICATION_EMAIL`.
11. Insert and update a support ticket through an authenticated session; confirm `created_at` is assigned by the database and remains unchanged on update.

Do not run live M-PESA transactions as part of automated CI. Use the configured Safaricom test environment or an explicitly approved low-value production smoke test.
