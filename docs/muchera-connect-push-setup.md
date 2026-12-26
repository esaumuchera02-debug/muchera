# Muchera Connect browser push setup

The application code and database schema support per-device browser subscriptions. Push delivery stays inactive until the Edge Function and secrets below are configured.

## 1. Configure the web app

Generate a VAPID key pair with a trusted Web Push tool. Add the public key to the production and preview build environments as:

- `VITE_VAPID_PUBLIC_KEY` — public VAPID key only.

Never expose the VAPID private key or service-role key to the browser.

## 2. Configure Supabase Edge Function

Deploy `supabase/functions/send-connect-push/index.ts` as `send-connect-push`. Set these function secrets:

- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (for example `mailto:hello@muchera.co.ke`)
- `PUSH_DISPATCH_SECRET` (a long random secret)

The function verifies the dispatch-secret header and uses the service role only server-side. It sends generic notification text; it never forwards message bodies, filenames, or file URLs.

## 3. Configure database dispatch

Enable the Supabase `pg_net` and `vault` extensions. Add these two secrets to Vault:

- `project_push_function_url` = `https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-connect-push`
- `project_push_dispatch_secret` = the exact same value as `PUSH_DISPATCH_SECRET`

The migration installs a trigger on `public.notifications`. If Vault or pg_net is unavailable, the trigger safely skips dispatch and in-app notifications continue to work.

## 4. Verify

Use HTTPS and a real browser profile. Test permission denial, enable/disable, two different user accounts, expired subscription cleanup (404/410), click-through routing, and that payloads contain no project message or file content. iOS browser push requires a supported installed web app context; desktop and Android support varies by browser.
