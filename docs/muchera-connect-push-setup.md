# Muchera Connect browser push setup

The application and database support per-device browser subscriptions. Push delivery stays inactive until the Edge Function, secrets, extensions and migrations below are configured.

## 1. Configure the web app

Generate a VAPID key pair with a trusted Web Push tool. Add the public key to production and preview build environments as:

- `VITE_VAPID_PUBLIC_KEY` — public VAPID key only.

Never expose the VAPID private key or service-role key to the browser.

## 2. Configure Supabase Edge Function

Deploy `supabase/functions/send-connect-push/index.ts` as `send-connect-push`. Set these function secrets:

- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (for example `mailto:hello@muchera.co.ke`)
- `PUSH_DISPATCH_SECRET` (a long random secret)

The function verifies the dispatch-secret header and uses the service role only server-side. It sends generic notification text; it never forwards message bodies, filenames, or file URLs.

## 3. Enable database extensions and Vault secrets

Enable the Supabase `pg_net`, `vault`, and `pg_cron` extensions. Add these two secrets to Vault:

- `project_push_function_url` = `https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-connect-push`
- `project_push_dispatch_secret` = the exact same value as `PUSH_DISPATCH_SECRET`

## 4. Apply migrations in order

Apply these migrations in the Supabase SQL editor, in order:

1. `20261226270000_project_push_and_email_preferences.sql`
2. `20261226280000_project_push_delivery_audit.sql`
3. `20261231200000_durable_project_push_dispatch_queue.sql`

The third migration replaces the fire-and-forget notification trigger with a durable outbox. It schedules a database job every minute. The job claims pending dispatches and calls the Edge Function. If the HTTP request never reaches the function, the processing lease expires after two minutes and the job is retried. If one or more devices fail, the outbox schedules exponential retries; each notification/device pair remains deduplicated by the delivery audit table. Dispatch stops after eight queue attempts.

If `pg_cron`, `pg_net`, or Vault is not enabled when the third migration runs, the queue and trigger are still installed but the schedule is not. Enable the missing extensions and rerun the third migration to install the schedule.

## 5. Verify

Check the schedule with:

```sql
select jobname, schedule, command
from cron.job
where jobname = 'project-push-dispatch-every-minute';
```

Check queued dispatches with:

```sql
select status, count(*)
from public.project_push_dispatch_queue
group by status
order by status;
```

Use HTTPS and a real browser profile. Test permission denial, enable/disable, two different user accounts, expired subscription cleanup (404/410), click-through routing, and that payloads contain no project message or file content. iOS browser push requires a supported installed web app context; desktop and Android support varies by browser.

## 6. Delivery audit and retry migration

The delivery audit records one row per notification/device pair, preventing duplicate sends for an already-sent notification. Transient provider failures (timeouts, rate limits and server errors) receive up to three attempts with short backoff. Expired endpoints (404/410) are removed and recorded as expired. The audit and dispatch queue are service-role-only; client and studio users cannot read device endpoints or delivery diagnostics.

## Project message email unsubscribe

Set `CONNECT_EMAIL_UNSUBSCRIBE_SECRET` in the production server environment to a random secret of at least 32 characters. Keep it private; rotating it invalidates previously issued links. Client project-message emails include a signed, expiring preference link. Opening the link does not change preferences; the recipient must confirm with the form's POST action. Confirmation disables only project-message emails. In-app and browser notifications remain unchanged. The endpoint never accepts a user ID from the request and verifies the signature before changing the recipient's preference.
