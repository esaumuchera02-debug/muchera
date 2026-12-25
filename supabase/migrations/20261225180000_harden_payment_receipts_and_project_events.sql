-- Keep payment receipts immutable and remove sensitive payment/storage paths
-- from project chat event metadata. The underlying project/payment records remain
-- available through their existing owner/admin RLS policies.

begin;

alter table public.custom_offer_sales
  drop constraint if exists custom_offer_sales_receipt_email_status_check;
alter table public.custom_offer_sales
  add constraint custom_offer_sales_receipt_email_status_check
  check (receipt_email_status in ('pending','sending','sent','failed','suppressed','not_provided'));

create or replace function public.prevent_confirmed_mpesa_receipt_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
begin
  if old.mpesa_receipt is not null
     and new.mpesa_receipt is distinct from old.mpesa_receipt then
    raise exception 'A confirmed M-PESA receipt cannot be changed';
  end if;
  return new;
end;
$function$;

drop trigger if exists immutable_print_order_payment_receipt on public.print_order_payments;
create trigger immutable_print_order_payment_receipt
before update of mpesa_receipt on public.print_order_payments
for each row execute function public.prevent_confirmed_mpesa_receipt_change();

drop trigger if exists immutable_custom_offer_payment_receipt on public.custom_offer_payments;
create trigger immutable_custom_offer_payment_receipt
before update of mpesa_receipt on public.custom_offer_payments
for each row execute function public.prevent_confirmed_mpesa_receipt_change();

drop trigger if exists immutable_custom_offer_sale_payment_receipt on public.custom_offer_sale_payments;
create trigger immutable_custom_offer_sale_payment_receipt
before update of mpesa_receipt on public.custom_offer_sale_payments
for each row execute function public.prevent_confirmed_mpesa_receipt_change();

drop trigger if exists immutable_project_payment_receipt on public.project_payments;
create trigger immutable_project_payment_receipt
before update of mpesa_receipt on public.project_payments
for each row execute function public.prevent_confirmed_mpesa_receipt_change();

-- Event messages are visible to both members of a project. Keep only the
-- reference needed by the UI, never the M-PESA receipt or private object path.
create or replace function public.append_project_order_event()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_project_id uuid;
  v_sender uuid;
  v_body text;
  v_meta jsonb;
  v_project public.client_projects;
begin
  if tg_table_name = 'project_quotes' then
    v_project_id := new.project_id;
    v_sender := new.created_by;
    if tg_op = 'INSERT' and new.status = 'sent' then
      v_body := 'A quote has been sent for review.';
      v_meta := jsonb_build_object('event_type','quote_sent','quote_id',new.id,'amount',new.total_amount,'payment_plan',new.payment_plan,'delivery_date',new.delivery_date);
    elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.status = 'sent' then
      v_body := 'A revised quote has been sent for review.';
      v_meta := jsonb_build_object('event_type','quote_sent','quote_id',new.id,'amount',new.total_amount,'payment_plan',new.payment_plan,'delivery_date',new.delivery_date);
    else
      return new;
    end if;
  elsif tg_table_name = 'project_payments' then
    if tg_op <> 'UPDATE' or new.status is not distinct from old.status or new.status <> 'paid' then return new; end if;
    v_project_id := new.project_id;
    v_sender := new.created_by;
    v_body := 'Payment confirmed by Safaricom.';
    v_meta := jsonb_build_object('event_type','payment_paid','payment_id',new.id,'quote_id',new.quote_id,'amount',new.amount,'payment_type',new.payment_type,'paid_at',new.paid_at);
  elsif tg_table_name = 'project_artwork_reviews' then
    v_project_id := new.project_id;
    v_sender := new.created_by;
    if tg_op = 'INSERT' then
      v_body := 'A proof is ready for your review.';
      v_meta := jsonb_build_object('event_type','proof_sent','review_id',new.id,'version',new.version,'file_name',new.file_name);
    elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
      v_body := case when new.status = 'approved' then 'The customer approved the proof.' else 'The customer requested changes to the proof.' end;
      v_meta := jsonb_build_object('event_type',new.status,'review_id',new.id,'version',new.version,'comment',new.client_comment);
    else
      return new;
    end if;
  elsif tg_table_name = 'client_projects' then
    v_project_id := new.id;
    v_sender := new.user_id;
    if tg_op = 'INSERT' then
      v_body := 'Project enquiry received. The studio will review the brief and prepare a quote.';
      v_meta := jsonb_build_object('event_type','enquiry_received','project_status',new.status);
    elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
      v_body := case when new.status = 'delivered' then 'Project completed and final files are ready.' else 'Project status updated to ' || replace(new.status,'_',' ') || '.' end;
      v_meta := jsonb_build_object('event_type',case when new.status = 'delivered' then 'completed' else 'project_status' end,'project_status',new.status);
    else
      return new;
    end if;
  else
    return new;
  end if;

  select * into v_project from public.client_projects where id = v_project_id;
  if not found then return new; end if;
  insert into public.project_messages(project_id,sender_id,body,kind,metadata)
  values (v_project_id,coalesce(v_sender,v_project.user_id),v_body,'event',coalesce(v_meta,'{}'::jsonb));
  return new;
end;
$function$;

create or replace function public.append_project_file_message()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
begin
  insert into public.project_messages(project_id,sender_id,body,kind,metadata)
  values (
    new.project_id, new.uploaded_by, 'Shared a file: ' || new.file_name, 'file',
    jsonb_build_object(
      'file_id',new.id,'file_name',new.file_name,
      'mime_type',new.mime_type,'size_bytes',new.size_bytes
    )
  );
  return new;
end;
$function$;

-- Remove sensitive fields from historical chat events as well.
update public.project_messages
set metadata = metadata - 'receipt' - 'file_path' -
  case when metadata->>'file_kind' = 'voice_note' then '' else 'storage_path' end
where metadata ? 'receipt'
   or metadata ? 'file_path'
   or (metadata ? 'storage_path' and metadata->>'file_kind' is distinct from 'voice_note');

commit;

-- Verification: each payment table must have the immutable-receipt trigger.
select event_object_table as table_name, trigger_name
from information_schema.triggers
where trigger_schema = 'public'
  and trigger_name in (
    'immutable_print_order_payment_receipt',
    'immutable_custom_offer_payment_receipt',
    'immutable_custom_offer_sale_payment_receipt',
    'immutable_project_payment_receipt'
  )
order by event_object_table;

-- Verification: no project message metadata should retain sensitive fields.
select count(*) as messages_with_sensitive_metadata
from public.project_messages
where metadata ? 'receipt'
   or metadata ? 'file_path'
   or (metadata ? 'storage_path' and metadata->>'file_kind' is distinct from 'voice_note');
