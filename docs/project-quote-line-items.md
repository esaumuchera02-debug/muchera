# Muchera Connect itemized project quotes

Apply `supabase/migrations/20261225120000_project_quote_line_items.sql` to the connected Supabase database before deploying the itemized quote UI.

## What changes

- Studio admins can add up to 30 quote rows, each with a description, whole-number quantity and whole-KES unit rate.
- The displayed quote total is calculated as the sum of quantity × rate.
- The database validates every submitted line item and rejects totals that do not equal the itemized sum.
- Existing quotes remain readable with an empty line-items array.
- New quote and invoice PDFs include the itemized breakdown.
- When a client accepts a quote, the existing immutable contract snapshot receives a copy of the line items.
- Accepted quote line items are locked together with the amount, scope, plan and target date. Changes require a new quote.

## Verification

- Run the repository quality-gate workflow (type-check, tests and production build).
- Confirm the SQL migration applies after the existing quote and contract tables have been provisioned.
- As studio admin, create a quote with multiple quantities and rates and confirm the displayed total.
- Attempt a direct database write with a mismatched total; the database trigger must reject it.
- Accept the quote as the client and confirm the contract snapshot includes the same line items.
- Confirm the emailed quote and invoice PDFs show each item and the agreed total.
- Confirm a legacy quote with no line items remains readable and can still be viewed.

No M-PESA payment or invoice ledger behavior changes in this migration.
