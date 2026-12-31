# Mobile Sasa delivery reports

The public Supabase Edge Function receives Mobile Sasa delivery-report webhooks and stores them in the private `mobilesasa_delivery_reports` ledger.

## Callback URL

```text
https://dwtvrsaydobwdodaxzhh.supabase.co/functions/v1/mobilesasa-delivery-report
```

Do not register this URL in Mobile Sasa until the function and migration have been deployed and the webhook secret has been configured.

## Supabase secrets

Set this Edge Function secret in the Supabase project:

- `MOBILESASA_WEBHOOK_SECRET`: the webhook signing secret from Mobile Sasa Settings → Webhooks. Never commit or paste it into chat.
- `MOBILESASA_WEBHOOK_SECRET_PREVIOUS`: optional temporary previous secret during a Mobile Sasa secret rotation. Remove it after the transition window.

The Supabase Edge Runtime provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to functions. If these are not available in your deployment, configure them as Edge Function secrets without exposing them to the browser.

The endpoint requires a valid `X-MobileSasa-Signature` HMAC-SHA256 signature over the exact raw request body, with a five-minute replay window. If Mobile Sasa also sends `X-MobileSasa-Secret`, it is checked as an additional credential. The function accepts only JSON POST requests and caps payloads at 64 KiB.

## Deploy

Apply the migration, then deploy the function:

```sh
supabase db push
supabase functions deploy mobilesasa-delivery-report
```

If applying migrations manually, run `supabase/migrations/20261231230000_mobilesasa_delivery_reports.sql` in the Supabase SQL Editor.

## Configure Mobile Sasa

In Mobile Sasa Settings → Integration, set the Delivery Reports callback URL to the URL above. Keep the default sender ID as `MOBILESASA` until the branded sender ID is confirmed active.

## Stored fields

Reports are idempotently upserted by `reference + status`, matching Mobile Sasa's at-least-once delivery model. The table is private: RLS is enabled and browser roles have no privileges. It stores normalized report fields and the original JSON payload for troubleshooting. Status values are `Delivered`, `Failed`, `Rejected`, `Expired`, `Unreachable`, and interim `Sent`.
