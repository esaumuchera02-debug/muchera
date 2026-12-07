# Muchera project M-PESA payments setup

This feature adds an admin-only STK request for accepted direct-studio quotes. A request is not considered paid until the public callback handler independently queries Safaricom and validates the amount, phone and receipt. Do not enable production requests until the SQL below has been applied and the production callback URL is reachable.

## Lovable Cloud SQL editor

Run this SQL in the connected Muchera database. This is a setup script, not a Git migration; Lovable manages schema and generated types.

```sql
create table if not exists public.project_payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  quote_id uuid not null references public.project_quotes(id) on delete cascade,
  payment_type text not null check (payment_type in ('deposit','full','balance')),
  amount numeric(12,2) not null check (amount > 0 and amount = round(amount,0)),
  phone text not null check (phone ~ '^254[17][0-9]{8}$'),
  status text not null default 'pending' check (status in ('pending','paid','failed')),
  merchant_request_id text,
  checkout_request_id text unique,
  mpesa_receipt text unique,
  result_code text,
  result_description text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists project_payments_project_created_idx
  on public.project_payments(project_id, created_at desc);

create unique index if not exists project_payments_one_pending_stage
  on public.project_payments(quote_id, payment_type) where status = 'pending';

alter table public.project_payments enable row level security;

create policy "Studio admins manage project payments"
  on public.project_payments for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Clients read own project payments"
  on public.project_payments for select to authenticated
  using (
    exists (
      select 1 from public.client_projects p
      where p.id = project_payments.project_id and p.user_id = auth.uid()
    )
  );

grant select on public.project_payments to authenticated;
revoke insert, update, delete on public.project_payments from anon, authenticated;
```

## Lovable Cloud secrets

The server reads the existing secrets: `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, and `MPESA_ENV=production`. Do not put credentials in GitHub or browser code.

Set `MPESA_CALLBACK_URL=https://muchera.co.ke/api/mpesa/callback` in Lovable Cloud secrets. Set `MPESA_TRANSACTION_TYPE=CustomerPayBillOnline` for a PayBill shortcode or `CustomerBuyGoodsOnline` for a Till / Buy Goods shortcode. Confirm the correct type with Safaricom before going live. The server also needs the existing `SUPABASE_SERVICE_ROLE_KEY` server secret already used by the generated server-side Supabase client. Never expose it to the browser.

## Before a live test

1. Confirm the SQL completed and the table exists.
2. Confirm the callback URL is deployed and reachable over HTTPS.
3. Confirm Daraja production credentials and shortcode are correct.
4. Start with a small, controlled payment on a phone you own.
5. Verify the payment row changes to `paid` and stores the Safaricom receipt. A browser response or STK acceptance alone is not proof of payment.

A 50/50 quote requests the deposit first (rounded up to a whole shilling); the balance is the exact remainder. A 100% upfront quote can only request the full amount. The partial unique index prevents duplicate pending prompts for the same quote and payment stage. A confirmed Safaricom failure can be retried after the failed result is recorded. If the server loses its connection after sending an STK request and cannot tell whether Safaricom accepted it, the record deliberately remains pending to prevent a duplicate charge; reconcile that attempt with Safaricom before manually clearing or retrying it.

Payment refunds, reversals and automated reconciliation are not included in this payment slice.


## Automatic M-PESA email receipts

The callback sends a branded receipt to the project's saved `contact_email` only after the payment is verified with Safaricom and recorded as paid. The receipt includes the payment amount, M-PESA receipt number, date, project reference, payment stage, accepted quote total and remaining balance. A deposit receipt shows the outstanding balance; a full or balance payment shows KES 0 remaining.

The existing Muchera transactional email setup is reused: `LOVABLE_API_KEY`, the configured Lovable sender domain `notify.muchera.co.ke`, and the sender `noreply@notify.muchera.co.ke`. The sender domain must be verified and enabled in Lovable email settings. No M-PESA credentials are used by the email sender.

Run this additive SQL in the Lovable Cloud SQL editor before deploying the receipt code:

```sql

alter table public.project_quotes
  add column if not exists invoice_email_status text not null default 'not_sent'
    check (invoice_email_status in ('not_sent', 'pending', 'sent', 'failed', 'suppressed')),
  add column if not exists invoice_email_sent_at timestamptz,
  add column if not exists invoice_email_error text;

alter table public.project_payments
  add column if not exists receipt_email_status text not null default 'not_sent'
    check (receipt_email_status in ('not_sent', 'pending', 'sent', 'failed', 'suppressed')),
  add column if not exists receipt_email_sent_at timestamptz,
  add column if not exists receipt_email_error text;
```

Email sending is idempotent per payment. If the email provider fails, the payment remains confirmed and the receipt email is marked failed; a repeated callback can retry the email without creating a second payment or receipt send. A missing or suppressed client email is recorded as suppressed. This does not change the payment's verified status.


## Automatic project invoices

When the studio sends a quote, the server emails the client a numbered invoice using the saved project email address. The invoice is based on the saved quote and includes the agreed scope, total, payment schedule and any target delivery date. For 50/50 terms it shows the commencement deposit and remaining balance; for full-upfront terms it shows the full amount due. The invoice is an email document, separate from the M-PESA receipt sent after verified payment.

Run this additional SQL in Lovable Cloud SQL Editor:

\`\`\`sql
alter table public.project_quotes
  add column if not exists invoice_email_status text not null default 'not_sent'
    check (invoice_email_status in ('not_sent', 'pending', 'sent', 'failed', 'suppressed')),
  add column if not exists invoice_email_sent_at timestamptz,
  add column if not exists invoice_email_error text;
\`\`\`
