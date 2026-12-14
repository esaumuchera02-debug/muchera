# Muchera Origin — website compliance implementation register

Last reviewed: 14 December 2026

This register distinguishes code changes from operational/legal work that cannot be verified from the repository alone. It is not a certification or legal opinion.

## Implemented in this change set

- Added Terms, Refunds, Cookies and Data Request routes.
- Reworked the Privacy Policy to explain purposes, data categories, lawful grounds, service-provider categories, international processing, retention principles, data-subject rights, children, AI-assisted briefs and deletion limitations.
- Added footer navigation to legal pages and removed generic social links that pointed to platform homepages rather than verified Muchera profiles.
- Updated the cookie panel so optional analytics can be accepted, rejected or customised with equally weighted actions; added policy links, dialog semantics, keyboard focus handling and Global Privacy Control disclosure.
- Added privacy/terms acknowledgement and age/parent-or-guardian confirmation to enquiry and print checkout forms, validated again by the server and timestamped with the notice/terms version in the order/enquiry records.
- Added a separate timestamp and channel record for optional WhatsApp/email promotional opt-in. Historical opt-in flags without a verifiable timestamp are suppressed by the migration rather than treated as current permission.
- Added a GitHub Actions workflow for the production build and Vitest suite on pull requests and pushes to main.
- A repository-wide ESLint run was attempted: it currently reports 8,259 issues (mostly existing Prettier formatting violations plus legacy lint errors across unrelated files). It is documented as a separate technical-debt task rather than making this compliance PR fail on unrelated baseline issues.
- The age/guardian field is a self-attestation only. It is not independent age verification or proof of parental authority; a proportionate verification process and child-specific safeguards still require legal/operational review.
- Added a site-wide skip link and visible keyboard focus styling.
- Kept the existing analytics consent module and essential basket/authentication flows intact.

## Repository-level observations to verify before claiming full compliance

### Third-party services and SDKs
The current code/package footprint includes Supabase, Lovable Cloud and AI Gateway, Google Maps Routes, Safaricom M-Pesa integration, email delivery packages, Google Fonts and externally hosted media. Confirm the live production configuration, exact subprocessors, data regions, contractual data-processing terms, retention settings and transfer safeguards. A package being installed does not prove it is active in production.

### Analytics and cookies
The consent implementation has purpose-based analytics choices and Google Consent Mode defaults. Verify the deployed analytics tags, network requests, Cloudflare/hosting telemetry and any tags injected by the hosting dashboard. Confirm that no optional analytics or marketing scripts fire before consent in every supported region and that the published cookie inventory matches production.

### Forms and data minimisation
Review every form and server function, including enquiry submissions, contact/brief assistant, client portal, checkout, artwork uploads, eTIMS fields and admin flows. Confirm every field is needed, explain optional fields, validate file types and sizes server-side, and set documented retention periods. Do not collect children's data without the required parental/guardian consent and safeguards.

### Marketing email unsubscribe
The checkout has an optional marketing opt-in flag. Verify whether any marketing campaigns are sent from the production system. If so, implement a signed unsubscribe endpoint, suppress opted-out addresses in the sending system, and include a working unsubscribe link in every marketing email. Transactional order messages should remain separate from marketing.

### Font, image and media licensing
The site loads Google Fonts and contains externally hosted image URLs as well as local assets. Retain a source-and-license record for each non-original asset and confirm commercial-use/attribution requirements. Do not assume a publicly accessible image is licensed for commercial use.

### Business details
The site currently exposes the Muchera Origin trading name, email, phone and Ngara/Nairobi location. Confirm the legal contracting entity/name, any required registration or tax details, official operating address, opening hours and customer support contact before adding them to public legal notices. Do not invent a company number or registered office.

### Reviews and marketing claims
No external profile URLs should be presented as Muchera's social accounts unless verified. Portfolio placeholder provenance is documented in the existing project rules; check each public case study and any testimonials manually. Remove fabricated reviews, unverifiable client endorsements, guaranteed outcomes, unsupported “best/leading” claims and misleading service statistics.

### Accessibility and visual quality
The global keyboard focus and skip link are implemented. Run automated and manual checks for WCAG 2.2 AA contrast, image alt text, keyboard-only operation, focus order, zoom/reflow, form error announcements, modal focus return and screen-reader labels on every route, including admin and client portal. Automated checks do not replace manual review.

## Release checklist

- [ ] Review legal wording with a Kenya-qualified legal/data-protection professional.
- [ ] Confirm legal business identity and controller contact details.
- [ ] Verify live SDKs, analytics tags, subprocessors and data-transfer safeguards.
- [ ] Apply `20261214120000_privacy_consent_audit.sql` to the production Supabase project before deploying the updated forms.
- [ ] Confirm retention schedule and execute deletion/retention procedures in Supabase/storage/email systems.
- [ ] If promotional email or WhatsApp campaigns are sent, implement and test channel-specific unsubscribe/opt-out suppression before sending; transactional order messages must remain separate.
- [ ] Complete full accessibility audit and remediate all critical/high issues.
- [ ] Confirm asset licensing for every production image, font and media asset.
- [ ] Review every testimonial, portfolio item, statistic and marketing claim.
- [ ] Run production build, unit tests, checkout/M-Pesa regression tests and mobile/keyboard tests.
- [ ] Triage and reduce the existing repository-wide ESLint/Prettier backlog; do not treat the current lint baseline as clean.

## Legal references

- Kenya Data Protection Act, 2019: https://kenyalaw.org/akn/ke/act/2019/24
- Data Protection (General) Regulations, 2021: https://kenyalaw.org/akn/ke/act/ln/2021/263/eng@2022-12-31
- ODPC guidance and regulatory framework: https://www.odpc.go.ke/data-protection-laws-kenya/
