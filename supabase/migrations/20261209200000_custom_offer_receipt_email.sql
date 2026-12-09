alter table public.custom_offer_sales
  add column if not exists client_email text,
  add column if not exists receipt_email_status text not null default 'pending'
    check (receipt_email_status in ('pending','sent','failed','suppressed','not_provided')),
  add column if not exists receipt_email_sent_at timestamptz,
  add column if not exists receipt_email_error text;
