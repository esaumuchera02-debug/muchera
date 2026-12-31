# Mobile Sasa SMS gateway

This branch adds an administrator-only Supabase Edge Function for sending a single test or transactional SMS through Mobile Sasa.

## Supabase Edge Function secrets

Set these in the Supabase project under Edge Functions → Secrets, never in GitHub or browser environment variables:

- `MOBILESASA_API_TOKEN`: the scoped `mbs_...` token. Keep it private.
- `MOBILESASA_SENDER_ID`: initially `MOBILESASA`; change only after a custom sender ID is approved and active.

Supabase provides `SUPABASE_URL` and `SUPABASE_ANON_KEY` to Edge Functions.

## Token scope

The token needs the Messages / send scope. Reports can be added later when delivery-report lookup or campaign reporting is implemented. Do not grant Billing, Contacts, Campaigns, or unrelated product scopes for this first gateway.

## Deploy

```sh
supabase functions deploy send-mobilesasa-sms
supabase secrets set MOBILESASA_API_TOKEN=... MOBILESASA_SENDER_ID=MOBILESASA
```

Never paste the token into source code, a commit, an issue, or a browser request.

## Request

Invoke `send-mobilesasa-sms` with the signed-in administrator's Supabase access token:

```json
{
  "phone": "0712345678",
  "message": "Muchera Origin test SMS. If you received this, SMS delivery is working."
}
```

The function verifies the caller's Supabase JWT and `admin` role before sending. It accepts one Kenyan mobile number and a message up to 1,000 characters.

A successful response means Mobile Sasa accepted the message, not that the handset received it. Keep the returned `messageId` for delivery-report lookup.
