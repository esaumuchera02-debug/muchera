-- Add PayPal as a second payment rail for existing project invoice stages.
begin;

alter table public.project_payments
  alter column phone drop not null,
  add column if not exists payment_method text not null default 'mpesa'
    check (payment_method in ('mpesa','paypal')),
  add column if not exists paypal_session_id uuid references public.paypal_payment_sessions(id) on delete restrict;

create unique index if not exists project_payments_paypal_session_unique
  on public.project_payments(paypal_session_id)
  where paypal_session_id is not null;

-- A PayPal row has no phone number; M-PESA rows must retain their Kenyan number.
alter table public.project_payments
  drop constraint if exists project_payments_payment_method_phone_check;
alter table public.project_payments
  add constraint project_payments_payment_method_phone_check
  check (
    (payment_method = 'mpesa' and phone is not null and phone ~ '^254[17][0-9]{8}$' and paypal_session_id is null)
    or (payment_method = 'paypal' and phone is null and paypal_session_id is not null)
  ) not valid;
alter table public.project_payments
  validate constraint project_payments_payment_method_phone_check;

commit;
