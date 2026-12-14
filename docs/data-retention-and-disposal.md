# Muchera Origin — data retention and disposal schedule

**Status:** Proposed operational schedule — owner approval and Kenya-qualified legal/tax review required before destructive automation.  
**Applies to:** Muchera Origin website, Supabase project, connected storage, transactional email, payment and hosting providers.  
**Review cadence:** Quarterly, and whenever a service, purpose, law, contract or data flow changes.

This schedule implements the storage-limitation and accountability requirements in sections 25 and 39 of Kenya's Data Protection Act, 2019 and regulation 19 of the Data Protection (General) Regulations, 2021. It is an operational proposal, not legal advice or a statement that every listed period is imposed by statute.

## Governing rules

1. Keep identifiable personal data only while it is reasonably necessary for its stated purpose or another documented lawful ground.
2. Separate tax/accounting evidence from optional customer contact, delivery, artwork and operational data. A tax retention duty does not automatically justify keeping every field in an order record for the same period.
3. The Tax Procedures Act, 2015, section 23 generally requires tax records to be kept for five years from the end of the reporting period to which they relate. Retain longer where an amended assessment or proceedings require it. Confirm the applicable tax period and record scope with the accountant.
4. Where a verified erasure request conflicts with a legal obligation or a legal claim, restrict access/use where appropriate, record the reason and retain only the minimum necessary evidence. Do not silently reject or delete the entire customer record.
5. Apply legal holds before disposal where litigation, a complaint, a tax audit, a payment dispute, fraud investigation or another preservation duty is active.
6. Deletion from the primary database does not prove deletion from object storage, email, provider systems, exports or backups. Track each location and provider separately.
7. Do not use a data-subject request as authority to erase another person's data. Verify identity and authority first.

## Proposed retention schedule

Periods below are operational targets for approval. A period tied to a tax record runs from the end of the relevant reporting period, not simply from the row's creation date.

| Data class / source | Purpose and proposed period | Disposal / review action |
|---|---|---|
| Unconverted service enquiries (service_enquiries) | Respond to the enquiry and manage follow-up; review 24 months after last meaningful activity. | Delete or irreversibly anonymise closed/stale enquiry details unless a live contract, dispute, legal hold or renewed enquiry justifies retention. Remove attachment objects separately. |
| Quotes and project correspondence (project_quotes, project_updates, non-financial client_projects fields) | Deliver work, support the client and resolve ordinary service issues; review 24 months after project closure. | Delete or anonymise contact and narrative fields no longer needed. Keep only the minimum project/financial evidence required by contract, law or a claim. |
| Print order operational details (print_orders) | Fulfil, deliver and support an order; review delivery address, delivery notes, artwork references and direct contact fields 90 days after completion/cancellation. | Remove or anonymise fields no longer needed. Preserve a minimal order/financial record if required for tax, accounting, payment reconciliation or a claim. Never cascade-delete payment evidence as a shortcut. |
| Print artwork (private print-artwork bucket) | Produce the customer's requested work; target deletion 90 days after completed/cancelled order unless the customer has an active revision/collection arrangement or a documented hold. | Delete the object and any known duplicate/export. Do not delete an active job's artwork. Confirm customer-facing terms disclose the artwork retention period. |
| Custom-offer source files and project deliverables | Complete the contracted work and any agreed revision period. | Set a contract-specific period; review 90 days after final delivery as a default target for temporary production copies. Client deliverables intentionally supplied for ongoing access are not treated as temporary working copies. |
| Order, quote, invoice and payment evidence (print_order_payments, project_payments, custom_offer_* and custom_offer_sales) | Accounting, tax compliance, reconciliation, fraud prevention and claims. Tax records: generally five years after the end of the relevant reporting period, subject to statutory exceptions. | Retain the minimum legally relevant financial evidence. Restrict access. Review whether phone numbers, delivery addresses, free-text notes and other non-tax fields can be removed earlier. Extend only for a documented exception. |
| In-app notifications (notifications) | Show recent account/project activity; proposed 12 months after creation. | Delete old notifications after review; preserve linked business records under their own schedule. |
| User accounts and roles (auth.users, user_roles) | Authentication and account administration while the account is active. | On verified account closure, disable access promptly and remove account/profile data when no longer needed. Preserve only separately justified records; remove role grants. Check auth-provider retention and cascade effects before deletion. |
| Privacy request register (privacy_data_requests) | Demonstrate receipt, verification, decision, response and completion. | Keep while open. After closure, review at 3 years as a proposed accountability/claims-evidence period; minimise request details and retain only the evidence needed. Obtain legal review before adopting this period. |
| Retention audit ledger (data_retention_actions) | Demonstrate review, legal hold and disposal actions. | Retain a minimal, non-content audit record for 5 years as a proposed accountability period, then review. Avoid copying personal data into reasons/evidence fields. |
| Application/security logs | Security, troubleshooting and abuse prevention; target 90 days unless an incident or legal hold requires longer. | Configure actual platform/provider log retention. Export only necessary incident evidence and protect it separately. |
| Database/object backups and provider copies | Disaster recovery and provider operations. | Record actual backup/PITR retention, expiry and restore behaviour from Supabase/Lovable and other vendor consoles. A deletion in the live database may remain in backups until their documented expiry; restrict backup access and reapply approved deletions after restoration where required. |
| Email provider copies and attachments | Deliver transactional communications and receipts. | Record provider retention and deletion/export capability. Remove unnecessary message copies/attachments where supported; do not assume deleting the Supabase row removes delivered email. |
| Safaricom M-Pesa / Google Routes / AI Gateway data | Payment processing, delivery calculation or AI-assisted brief handling. | Confirm provider-specific contractual/statutory retention, region, subprocessors and deletion paths. Retain only provider references needed for reconciliation; do not promise deletion from a provider until confirmed. |

## Mandatory exception handling

A legal hold must identify the affected record category/reference, the reason, the approving operator, the start date, the review date and the release decision. Holds must be reviewed at least quarterly. A hold pauses disposal only for the covered data and purpose; it is not permission to keep unrelated data indefinitely.

For tax evidence, retain records through the statutory period and longer where section 23(3) applies (amended assessments or proceedings). The accountant should identify which records actually form part of the tax record.

For erasure requests, verify the requester and authority, search all relevant systems, identify lawful exceptions, restrict processing where appropriate, document the decision, and notify relevant processors/recipients where required. The General Regulations provide a 14-day response period for erasure requests; route requests to a responsible operator immediately and track the applicable deadline. Confirm deadline calculation and any other request-specific timelines with counsel.

## Operational disposal procedure

1. Open a review entry in the data_retention_actions table for each category/system reviewed. Do not place full customer content, identity documents, passwords, PINs or payment credentials in the ledger.
2. Identify the records and all copies: Supabase tables, print-artwork objects, generated PDFs, email attachments, exports, connected vendors and backups.
3. Check for active work, outstanding payment, statutory retention, dispute, complaint, legal hold and contractual commitments.
4. Approve a specific action: retain with reason and next review date, restrict, anonymise, delete, request vendor deletion, or place/release a hold.
5. Perform deletion only in the relevant system using an authorised operator. For storage, verify object deletion. For providers, obtain and record confirmation where available.
6. Record the outcome, systems covered, operator, timestamp and evidence reference. Do not put sensitive payloads into evidence notes.
7. Verify that customer-facing functionality, payment reconciliation and accounting records still work. Where a backup may restore the data, document its expiry and the post-restore deletion procedure.
8. Notify the requester of the outcome where the action responds to a data-subject request.

## Quarterly review checklist

- [ ] Review stale enquiries, closed projects and completed/cancelled orders against the schedule.
- [ ] Review temporary artwork and generated-document objects.
- [ ] Review old notifications and account closure requests.
- [ ] Review all open privacy requests and response deadlines.
- [ ] Review all active legal holds and next review dates.
- [ ] Reconcile database, Storage, email, payment, AI, hosting and backup retention.
- [ ] Confirm no data is being kept solely because deletion is inconvenient.
- [ ] Record decisions and evidence in the retention audit ledger.

## Production facts still to verify

- Exact Supabase/Lovable project region, backup/PITR configuration, backup expiry and restore behaviour.
- Actual Storage buckets, object policies, signed URL expiry, orphaned objects and copies made by staff.
- Email provider retention, attachment storage, suppression and deletion behaviour.
- Safaricom, Google Routes and AI Gateway/model-provider contractual retention and deletion paths.
- Whether tax/accounting records generated by the system are actually used as official records and what the accountant requires.
- Contractual revision/collection promises for artwork and project deliverables.

## Legal references

- Data Protection Act, 2019: sections 25, 34, 39 and 40.
- Data Protection (General) Regulations, 2021: regulations 12, 19 and 35.
- Tax Procedures Act, 2015: section 23.

Official references:
- https://kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31
- https://kenyalaw.org/akn/ke/act/ln/2021/263/eng@2022-12-31
- https://kenyalaw.org/akn/ke/act/2015/29
- https://www.odpc.go.ke/wp-content/uploads/2026/07/ODPC-%E2%80%93-Guidance-Note-for-Data-Protection-Policies.pdf
