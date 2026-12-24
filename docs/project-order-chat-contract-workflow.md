# Project order chat and accepted quote contracts

This workflow extends Muchera Connect's existing `client_projects`, `project_messages`, quote, payment, artwork-review and private-file records. It deliberately does not create a second orders table or a second payment ledger.

## Customer journey

1. A signed-in customer submits a project brief. The enquiry event appears in that project's chat.
2. The studio sends a formal quote. The quote and invoice email remain linked to the project.
3. The customer opens the quote, reads the terms, checks the agreement box and selects **Accept & continue to payment**. The database records the accepted quote and creates an immutable contract snapshot in the same transaction.
4. The accepted quote is locked. Any change must be sent as a new quote and accepted again.
5. For projects using the studio's direct/discuss payment route, the M-PESA payment panel becomes available. The existing server-side Daraja callback verification and reconciliation remain the only source of a paid status.
6. The studio uploads numbered proof artwork. The project moves to **Client review** and a proof-ready email and in-app notification are sent. Approval moves it to **Approved**; requesting changes moves it back to **In progress**.
7. Quote, verified payment, proof, approval/change request and project status events appear as neutral activity cards in the project's live chat. Each card links to the relevant action in the workspace.
8. The studio marks the project delivered and shares final files. The existing delivery area remains the secure file destination. The project progress stages are Submitted, Brief review, Quote sent, In progress, Client review, Approved and Completed.

## Contract record

The accepted snapshot stores:
- Muchera Origin trading name and the studio address in the studio profile at the time of acceptance.
- Customer name and email, project title and accepted scope.
- Total price, payment plan, deposit, balance and target date.
- Revision policy, proof approval responsibilities, cancellation/refund handling, ownership, portfolio permission, disputes and electronic acceptance text.
- Quote version, terms version, accepting account and timestamp.
- One private post-completion customer rating, visible only to the customer and studio.

The snapshot is read-only to authenticated users. The quote is locked after acceptance. A new quote version is required for any change. Customers and studio admins can read the contract only through the project's existing access boundary.

## Deployment

Apply the additive migration `supabase/migrations/20261225100000_project_quote_contracts_and_order_events.sql` to the connected Supabase database before deploying the application build.

The migration expects the existing connected-database tables:
- `project_quotes` from `docs/lovable-cloud-project-quotes-setup.md`
- `project_payments` from `docs/project-mpesa-payments-setup.md`
- `project_artwork_reviews` from `supabase/migrations/20261216100000_project_artwork_approvals.sql`
- `client_projects`, `project_messages` and `studio_profile` from the existing project/workroom migrations

Do not paste Daraja credentials into SQL or browser code. This change reuses the existing M-PESA server integration; it does not add a new callback or mark payments paid from browser events.

## Verification checklist

- Customer A can read only their own quote, contract, project chat and files.
- Customer B cannot read Customer A's records or accept Customer A's quote.
- A customer cannot create or edit quote/contract records directly.
- Accepting a sent quote creates exactly one contract snapshot and records the acceptance timestamp.
- A declined quote does not create a contract.
- Accepted quote scope, amount, plan and due date cannot be edited.
- A new quote can be sent without changing the previous accepted contract.
- An M-PESA prompt is available only after quote acceptance for direct/discuss projects; only the verified Safaricom callback can set payment status to paid.
- Proof upload is allowed only once the project is In progress, sends an email and in-app alert, and moves the project to Client review. Approval moves it to Approved; a change request moves it back to In progress.
- The customer can submit one private rating after completion; the rating appears in the project chat and studio notifications.
- Project messages and event cards update through the existing Supabase Realtime channel.
- Footer and studio contact sections read the same location value from the studio profile.
