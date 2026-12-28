# Muchera Origin — privacy and data protection implementation checklist

**Status:** Implementation and owner-verification checklist. This is not a legal opinion, registration certificate, or guarantee against claims.
**Jurisdictional focus:** Kenya. Review whenever products, providers, data flows, or laws change.

## What this repository currently implements

- Public privacy request intake at `/data-request`, backed by a private `privacy_data_requests` table.
- Request categories for access, correction, deletion, objection, restriction, consent withdrawal, portability and other privacy concerns.
- Basic anti-abuse controls and a private request reference.
- Client status lookup using the request UUID and the same email address, with IP-based rate limiting; the lookup returns only request type, status and timestamps.
- Admin-only request review, identity-verification status and decision notes.
- Append-only request event history for receipt, status changes, identity status changes and note changes.
- Existing privacy, cookie and terms routes, consent settings and a proposed data-retention schedule.

## Important limits — do not represent these as completed

- The portal does not automatically export all personal data, erase accounts, delete Storage objects, erase vendor copies, or purge backups.
- A status marked completed is an operator's recorded decision, not proof of deletion from every system. The operator must document each system checked and evidence obtained.
- The proposed retention schedule is not an automatic deletion job. Do not advertise automatic 30-day or 90-day deletion.
- The public request tracker is a status view, not a complete legal response or delivery of the requested data.
- The request event log is an application audit trail, not an immutable external archive.
- The website privacy notice still needs the actual controller identity and verified provider/subprocessor disclosures before it can be considered final.

## Owner actions required before describing the site as fully compliant

### 1. Confirm controller identity and ODPC registration position

- [ ] Confirm the legal person who operates MUCHERA ORIGIN (full legal name or registered entity name), trading name, business address and privacy contact. Do not publish a guessed identity.
- [ ] Confirm annual turnover/revenue and employee count for the relevant period.
- [ ] Check the ODPC registration exemption test. ODPC guidance says an organisation is generally exempt from mandatory registration only if it meets both the annual turnover/revenue below KES 5 million and fewer than 10 employees tests, subject to listed categories that are not exempt regardless of size.
- [ ] Confirm whether any processing activity falls into a mandatory-registration category, including whether the business is wholly or mainly engaged in direct marketing, education, hospitality, financial services or another listed category.
- [ ] If registration is required, apply and retain the certificate; do not claim registered until the certificate is actually issued.
- [ ] Confirm whether a Data Protection Officer appointment is legally required for the actual activities and document the responsible privacy contact in any event.

### 2. Verify the privacy notice against live operations

- [ ] Confirm each provider currently receives personal data: Supabase, Lovable hosting/cloud, transactional email, Safaricom M-Pesa, Google Maps/Routes, AI Gateway/model provider, analytics and any support or messaging tools.
- [ ] Record each provider's role (processor or independent controller), data categories, purposes, processing location, subprocessors, retention and deletion controls.
- [ ] Review and retain written processor agreements and confidentiality/security commitments where required.
- [ ] Identify any transfers outside Kenya and document the applicable transfer mechanism/safeguards before relying on them.
- [ ] Confirm whether analytics, marketing pixels, embedded media, fonts and other third-party scripts actually load before consent; test accept, reject, withdrawal and Global Privacy Control behaviour.
- [ ] Keep marketing consent separate from service messages; maintain proof of opt-in and a working unsubscribe/objection process.
- [ ] Confirm the legal controller identity, privacy contact and actual complaint escalation route in the public notice.

### 3. Operate the data-subject request workflow

- [ ] Monitor statutory response targets by request type using the ODPC's current guidance: access 7 days; rectification 14 days; erasure 14 days; restriction 14 days; objection generally 14 days (direct-marketing objections require prompt handling and the shorter applicable timeline); portability 30 days. Confirm the applicable trigger, any permitted extension, exceptions and current guidance with counsel. The admin dashboard shows indicative targets only; it is not a legal deadline calculator and does not pause clocks during identity checks unless the law permits it.

- [ ] Check the queue at least each business day and assign an accountable operator.
- [ ] Verify identity and authority proportionately before disclosure, correction or deletion. Do not request identity documents through the public form or ordinary email unless a secure, necessary process has been selected.
- [ ] Calculate and track the applicable statutory deadline for each request type; do not assume one deadline applies to all rights.
- [ ] For access/portability, compile the correct person's data, exclude third-party data and privileged/security material where legally justified, review the export, and deliver through a secure channel.
- [ ] For correction, update relevant systems and notify recipients/processors where required.
- [ ] For erasure, assess necessity, lawful exceptions, tax/accounting duties, payment reconciliation, legal claims and legal holds. Restrict processing where appropriate if some records must remain.
- [ ] Search primary database, Supabase Storage, generated documents, email copies, exports, staff devices, connected providers and backup expiry/restore procedures.
- [ ] Record decisions and reasons without copying unnecessary personal data into notes.
- [ ] Tell the requester what was done, what could not be done and why, and the available complaint route.
- [ ] Do not close a request merely because the form was received or the database row was updated.

### 4. Retention and deletion

- [ ] Approve the proposed retention schedule with a Kenya-qualified lawyer/accountant and adapt it to actual contracts and record types.
- [ ] Confirm which financial records are tax records and apply the correct statutory retention start date and exceptions.
- [ ] Separate accounting evidence from delivery addresses, phone numbers, artwork, briefs and other operational fields that may be deleted earlier.
- [ ] Implement and test disposal separately for database rows, Storage objects, email attachments, exports and provider copies.
- [ ] Confirm actual Supabase/Lovable backup and point-in-time recovery retention; document how deletions are reapplied after restoration.
- [ ] Test deletion in staging first. No destructive production automation until the owner approves the schedule and every data location has a tested deletion path.
- [ ] Maintain legal holds for disputes, investigations, complaints and audits; review holds regularly.

### 5. Security and incident response

- [ ] Maintain least-privilege access, MFA for admin/provider accounts, private Storage buckets, short-lived signed links, RLS tests and secret rotation procedures.
- [ ] Review admin access and remove former staff/contractors promptly.
- [ ] Keep an incident response contact tree and a breach register.
- [ ] Have a documented containment, assessment, evidence-preservation, notification and recovery procedure.
- [ ] Under the Act, assess the 72-hour Data Commissioner notification requirement when a breach creates a real risk of harm; processor-to-controller notification may have a shorter 48-hour requirement under the General Regulations.
- [ ] Prepare a process for communicating qualifying breaches to affected people and recording the reasons/timing.
- [ ] Conduct a DPIA before processing likely to create high risk to people's rights and freedoms.

### 6. Consumer and website operations

- [ ] Ensure prices, quote scope, delivery fees, turnaround times, cancellation/refund terms and payment instructions are accurate and visible before purchase.
- [ ] Keep order confirmations, receipts, accepted quotes, delivery/approval evidence and complaint handling records.
- [ ] Make no unsupported claims such as "100% secure", "automatically deleted", "fully compliant", or "ODPC registered" unless independently verified.
- [ ] Keep terms, privacy, cookie and refund notices consistent with actual product behaviour.
- [ ] Provide a working support route and preserve complaint handling evidence.

## Legal reference points to verify with counsel

- Kenya Data Protection Act, 2019, including data protection principles, transparency, data subject rights, security, breach notification and cross-border processing.
- Data Protection (General) Regulations, 2021.
- Data Protection (Registration of Data Controllers and Data Processors) Regulations, 2021.
- ODPC 2026 Guidance Notes for Data Protection Policies, including the data-subject-rights response timeline table.
- Tax Procedures Act, 2015, for applicable tax record retention.

Official sources:
- https://www.odpc.go.ke/data-protection-laws-kenya/
- https://www.odpc.go.ke/rights-of-a-data-subject/
- https://www.odpc.go.ke/faqs/
- https://odpc.go.ke/wp-content/uploads/2026/07/ODPC-%E2%80%93-Guidance-Note-for-Data-Protection-Policies.pdf
- https://kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31
- https://kenyalaw.org/akn/ke/act/ln/2021/263/eng@2022-12-31
