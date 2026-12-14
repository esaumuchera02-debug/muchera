# Muchera Origin — third-party data and service inventory

Last reviewed: 15 December 2026

## Scope and limitations

This is a static source-code inventory of the repository at the review commit. It identifies integrations visible in application code and package configuration. It is **not** proof of the production network, vendor account configuration, contractual terms, hosting region, retention, subprocessors or deletion behaviour. Lovable Cloud/hosting dashboard injections, production secrets and provider consoles must be inspected separately before this register can be marked complete.

## Integrations visible in application source

| Provider / service | Observed implementation | Data or access potentially involved | Current evidence / follow-up |
|---|---|---|---|
| Supabase | Browser client in `src/integrations/supabase/client.ts`; server admin client in `src/integrations/supabase/client.server.ts`; auth state in root and authenticated routes | Account/authentication data; records submitted to database; server-side service-role access | Confirm project region, auth settings, RLS for every table, storage policies, backups, retention and processor terms in the actual Supabase project. Never expose the service-role key. |
| Lovable Cloud Auth | OAuth adapter in `src/integrations/lovable/index.ts` using `@lovable.dev/cloud-auth-js` and Supabase session exchange | OAuth provider and account/session identifiers | Confirm enabled OAuth providers, redirect domains, data flows and applicable processor terms in Lovable settings. |
| Lovable AI Gateway | `src/lib/brief.functions.ts` calls `generateResponse` with the signed-in user's project description and service catalogue | User-submitted brief text is sent to an AI provider through the gateway | The brief form tells users the description is sent to an AI service and warns against sensitive details. Confirm gateway/model provider, region, retention/training terms and contractual transfer safeguards. |
| Lovable managed email | `src/lib/email-templates/send-email.ts` uses `@lovable.dev/email-js`; transactional templates include customer confirmations, project updates and payment receipts | Recipient email address, message content and attached receipt/invoice PDFs where applicable | Confirm sender domain, delivery region, provider retention, suppression handling, DPA and deletion/export process in the provider account. Transactional email is not a marketing opt-in. |
| Google Routes API | `src/lib/print-checkout.functions.ts` calls `https://routes.googleapis.com/directions/v2:computeRoutes` to calculate delivery distance/fees | Delivery origin/destination address or coordinates and route request metadata | Confirm API project, key restrictions, billing, enabled APIs, data terms and whether address data is logged. The API key must remain server-side. |
| Safaricom Daraja / M-Pesa | `src/lib/mpesa.server.ts` calls Safaricom OAuth, STK Push and STK query endpoints | Customer phone number, payment amount, order/account reference and transaction identifiers | Confirm production vs sandbox configuration, callback security, merchant contract, transaction-data retention and reconciliation/deletion obligations. |
| Google Fonts | Root route loads Manrope, Inter and Space Grotesk from `fonts.googleapis.com` and `fonts.gstatic.com` | Browser IP address, user-agent/request metadata and font request | This is a third-party browser request on page load, not an analytics tag. Decide whether to self-host fonts or document the external request and review applicable terms/transfer disclosures. |

## Package dependencies needing confirmation

The manifest includes `@lovable.dev/webhooks-js`. A production use was not established by the inspected integration points; confirm whether it is used by generated/runtime code or remove it if genuinely unused. Package presence alone does not prove runtime data transfer.

## Tracking and consent observations

- `src/lib/consent-defaults.js` establishes Google Consent Mode defaults with analytics and advertising signals denied, and restores stored per-purpose choices.
- `src/lib/consent.ts` persists analytics and advertising choices separately and honours Global Privacy Control.
- `src/routes/__root.tsx` loads the consent-default script before application content.
- The inspected root route does not itself load a Google Analytics or Google Tag Manager script. This does not rule out tags injected by hosting dashboards, tag managers, third-party widgets or production configuration.
- Google Fonts is loaded independently of the optional analytics/advertising consent signals. It should be treated as an external asset request in the privacy notice/vendor review.

## Required production verification before completion

1. Inspect the deployed page's Network panel in a clean browser before consent, after reject, after accept and after withdrawal. Export a HAR for each state with sensitive headers/cookies removed.
2. Check page source and runtime scripts for Google Tag Manager, Google Analytics, pixels, session replay, error telemetry, chat widgets, video embeds and hosting-injected scripts.
3. Inspect cookies, local storage, session storage and IndexedDB before/after each consent choice. Confirm Global Privacy Control behaviour in a supported browser.
4. For each provider above, record the actual legal entity, controller/processor role, purpose, exact data fields, hosting/processing country, subprocessors, retention, DPA/contract, transfer mechanism and deletion/request route.
5. Verify production secrets and API key restrictions in Lovable, Supabase, Google Cloud and Safaricom dashboards. Do not put secret values in this repository or audit document.
6. Decide whether to self-host Google Fonts; if retained, describe the external font request accurately in the privacy/cookie disclosures.
7. Reconcile this register with the live cookie inventory and privacy policy only after the production evidence has been collected.

## Status

**Partially inventoried — not production-verified.** No claim of full third-party SDK or international-transfer compliance is made by this document.
