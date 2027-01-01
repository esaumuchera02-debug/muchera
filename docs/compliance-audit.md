# Muchera Origin — website compliance implementation register

Last reviewed: 15 December 2026

This register distinguishes repository changes from production and operational work. It is not a legal certification or legal opinion.

## Implemented in the repository

- Terms, Refunds, Cookies and Data Request routes exist and are registered in the TanStack router tree, alongside Privacy.
- Privacy Policy describes information categories, purposes, lawful grounds, provider categories, international processing, retention principles and data-subject rights.
- Footer links to legal pages and cookie settings.
- Cookie choices offer accept, reject and customise controls; optional analytics defaults are denied and consent signals are updated from saved choices.
- Enquiry and print checkout forms include privacy/terms acknowledgement and an age/parent-or-guardian declaration; both server-side submission handlers now reject missing acknowledgements.
- Global skip link and visible keyboard focus styling are present.
- Checkout no longer displays a promotional opt-in promising an opt-out path that has not yet been implemented. Promotional campaigns must remain disabled until a separate opt-in, signed unsubscribe and suppression workflow is implemented and tested.
- Checkout submits company name and KRA PIN only when the customer requests an eTIMS invoice; server validation requires both fields for that request.
- Guest print-order payment status and payment retry require a random per-order capability token. Only its SHA-256 hash is stored; order IDs alone cannot retrieve status or trigger payment prompts.
- The personal data request page now submits to a server-side intake function and records a minimal request in a private `privacy_data_requests` table. Direct anon/authenticated table access is revoked by RLS; public intake is validated, uses a honeypot and limits each email to three submissions per rolling 24 hours. Each request receives a reference. This is intake and tracking only: identity verification, decisions, fulfilment, customer notifications and deletion remain manual/not yet implemented.
- A proposed data-retention and disposal schedule is documented in `docs/data-retention-and-disposal.md`. A private append-only `data_retention_actions` ledger records authorised review/disposal evidence. No automatic deletion is enabled; retention periods and provider backup settings require owner/accountant/legal review.
- GitHub Actions now runs TypeScript type-checking, unit tests and a production build for pull requests and `main` pushes. The latest recorded run passed all three stages. Repository-wide lint remains a separate known issue: the initial lint run reported 8,232 errors and 17 warnings, predominantly existing Prettier violations.

## Remaining release gates — do not mark complete until evidence is recorded

A repository-level third-party service inventory has been added at `docs/third-party-data-inventory.md`. It is a static-code inventory only; production scripts, vendor contracts, regions, retention and transfer safeguards remain unverified.

### 1. Legal identity and notices
- Confirm and record the operator's full legal name for customer-facing notices, invoices and contracts; the owner has confirmed that MUCHERA ORIGIN is operated by an individual using a trading name, not a limited company. Do not invent or imply incorporation. Confirm the official service address and controller contact before treating this gate as complete.
- ODPC registration status is currently unknown. Complete the threshold and scheduled-purpose assessment in `docs/odpc-registration-assessment.md`; do not claim registration or exemption until annual revenue, employee count, processing purposes and any controller/processor roles are confirmed.
- Have privacy, terms, refunds and cookies wording reviewed by a Kenya-qualified data-protection/legal professional.
- Do not publish an invented company number, registered office or regulatory registration claim.

### 2. Third-party services and international transfers
- Inventory every live production SDK, script, embedded media provider, email provider, hosting/telemetry service and subprocessors. The package manifest alone does not prove a package is active.
- For each provider record purpose, data fields disclosed, controller/processor role, hosting region, retention, DPA/contract, transfer mechanism and deletion procedure.
- Verify Supabase/Lovable Cloud, AI Gateway/model provider, Google Maps Routes, Safaricom M-Pesa, email delivery and analytics/hosting scripts against production configuration.

### 3. Cookies and tracking
- Inspect production network requests in a clean browser before consent, after reject, after accept and after withdrawal. Test Global Privacy Control.
- Confirm no optional analytics/advertising cookies, pixels, tags or local storage run before the relevant choice. Verify Google Consent Mode defaults and any tags injected by hosting dashboards.
- Publish a cookie inventory with actual names, provider, purpose, category and expiry. Update the cookie policy only from observed production evidence.

### 4. Data minimisation and security
- Audit every public and authenticated form, server function, admin flow, client portal, contact/brief assistant, checkout, eTIMS field and artwork upload.
- For each field record necessity, purpose, optional/required status, validation, access policy, retention and deletion path.
- Verify server-side MIME/type and size checks, private storage, signed URL expiry, RLS and least-privilege access. Never expose service-role credentials in browser code.
- Confirm guardian declarations are appropriate for actual services and do not imply age verification that is not performed.

### 5. Retention, access and deletion
- A proposed schedule and disposal runbook now exist at `docs/data-retention-and-disposal.md`; it separates operational customer details from minimum tax/payment evidence and records legal-hold and provider-copy requirements.
- An append-only `data_retention_actions` table is available to authenticated studio admins for review and disposal evidence. It does not delete data or provide an automatic purge.
- Owner, accountant and Kenya-qualified legal review must approve the proposed periods before destructive automation. Verify the actual Supabase/Lovable backup and PITR settings, Storage objects, email provider copies, payment/AI/Google subprocessors and restore process before claiming end-to-end deletion.
- The /data-request page logs submissions in `privacy_data_requests`; authorised studio staff must review the table, verify identity/authority, record decisions and reasons, track applicable deadlines and retain completion evidence. The intake does not itself verify identity, send an acknowledgement email, delete records or propagate deletion to Storage, email providers, backups or subprocessors. Do not claim automated fulfilment.

### 6. Marketing communications
- Promotional messaging must remain disabled until a separate, unticked-by-default opt-in is stored with timestamp, channel, notice/version and source.
- Implement a signed, single-purpose unsubscribe endpoint and suppression list in the actual sending system; unsubscribe must work without login and suppress future campaigns.
- Include a working unsubscribe link in every marketing email and a clear opt-out method for WhatsApp campaigns. Keep transactional messages separate.
- Test subscribe, unsubscribe, repeat campaign suppression, invalid/expired tokens and re-subscription.

### 7. Accessibility and deceptive design
- Run automated scans and manual WCAG 2.2 AA checks on public pages, checkout, dialogs, admin and client portal: contrast, meaningful alt text, keyboard-only operation, focus order/return, zoom/reflow, labels, errors, status announcements and screen-reader semantics.
- Check all fees, rush charges, delivery estimates, taxes and quote-only items at every point before payment. Confirm displayed totals equal server-calculated totals.
- Review every testimonial, rating, client logo, portfolio claim, statistic and guarantee against evidence. Remove fabricated reviews and unsupported claims.
- Verify no preselected marketing choices, obstructive consent flows, false urgency or misleading button hierarchy.

### 8. Asset licensing
- Create a register for every non-original photograph, illustration, icon, font, video and audio asset: source URL, creator, licence, commercial-use permission, attribution, download date and proof.
- Verify Google Fonts and externally hosted media under their actual licences/terms. Public availability is not a licence.

### 9. Release verification
- Run production build, TypeScript type-check and unit tests (automated workflow configured; latest run passed). Resolve the repository-wide lint backlog (8,232 errors / 17 warnings reported by the initial run) and add a clean lint gate.
- Run route smoke tests for every legal route after deployment.
- Run checkout/M-Pesa callback and payment retry regression tests in the appropriate test environment.
- Test mobile layout, keyboard navigation, cookie choices and privacy requests in supported browsers.
- Record the deployed commit, test outputs, unresolved issues and approval before calling the site production-compliant.

## Evidence references
- Kenya Data Protection Act, 2019: https://kenyalaw.org/akn/ke/act/2019/24
- Data Protection (General) Regulations, 2021: https://kenyalaw.org/akn/ke/act/ln/2021/263/eng@2022-12-31
- ODPC guidance: https://www.odpc.go.ke/data-protection-laws-kenya/
