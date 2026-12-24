-- Immutable, per-quote contract snapshots and order activity events in Muchera Connect.
-- Existing project_quotes/project_payments tables are provisioned in the connected Supabase project.

begin;

alter table public.project_messages
  add column if not exists kind text not null default 'text'
    check (kind in ('text','file','event')),
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists project_messages_project_kind_created_idx
  on public.project_messages(project_id, kind, created_at asc);

-- Add a distinct approved stage so proof approval advances the project timeline.
alter table public.client_projects drop constraint if exists client_projects_status_check;
alter table public.client_projects
  add constraint client_projects_status_check
  check (status in ('submitted','reviewing','quoted','in_progress','client_review','approved','delivered'));

create table if not exists public.project_contracts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  quote_id uuid not null references public.project_quotes(id) on delete restrict,
  version integer not null check (version > 0),
  terms_version text not null,
  business_name text not null,
  business_address text not null default '',
  customer_name text not null,
  customer_email text not null,
  project_title text not null,
  scope text not null,
  total_amount numeric(12,2) not null check (total_amount > 0),
  payment_plan text not null check (payment_plan in ('50_50','full_upfront')),
  delivery_date date,
  terms_snapshot jsonb not null,
  accepted_by uuid not null references auth.users(id),
  accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (quote_id),
  unique (project_id, version)
);

create index if not exists project_contracts_project_accepted_idx
  on public.project_contracts(project_id, accepted_at desc);

create table if not exists public.project_reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.client_projects(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1200),
  created_at timestamptz not null default now()
);
create index if not exists project_reviews_created_idx on public.project_reviews(created_at desc);

alter table public.project_reviews enable row level security;
revoke all on public.project_reviews from anon, authenticated;
grant select on public.project_reviews to authenticated;
grant all on public.project_reviews to service_role;
drop policy if exists "Project members read own project reviews" on public.project_reviews;
create policy "Project members read own project reviews"
  on public.project_reviews for select to authenticated
  using (
    customer_id = auth.uid()
    or public.has_role(auth.uid(),'admin')
  );

create or replace function public.submit_project_review(
  p_project_id uuid,
  p_rating integer,
  p_comment text default ''
) returns public.project_reviews
language plpgsql security definer set search_path = public
as $$
declare
  v_project public.client_projects;
  v_review public.project_reviews;
  v_comment text := trim(coalesce(p_comment,''));
begin
  if auth.uid() is null then raise exception 'Sign in to leave a project review'; end if;
  if p_rating not between 1 and 5 then raise exception 'Choose a rating from 1 to 5'; end if;
  if char_length(v_comment) > 1200 then raise exception 'Review is too long'; end if;

  select * into v_project from public.client_projects
    where id = p_project_id and user_id = auth.uid() and status = 'delivered'
    for update;
  if not found then raise exception 'Only the owner of a completed project can leave a review'; end if;

  insert into public.project_reviews(project_id,customer_id,rating,comment)
    values (v_project.id,auth.uid(),p_rating,v_comment)
    returning * into v_review;

  insert into public.project_messages(project_id,sender_id,body,kind,metadata)
    values (v_project.id,auth.uid(),'Customer rated the completed project ' || p_rating || ' out of 5.',
      'event',jsonb_build_object('event_type','review_submitted','rating',p_rating,'comment',v_comment));

  perform public.create_user_notification(admin.user_id,'New project rating',
    v_project.contact_name || ' rated ' || v_project.title || ' ' || p_rating || ' out of 5.',
    '/admin','review',v_review.id)
    from public.user_roles admin where admin.role = 'admin';

  return v_review;
end;
$$;
revoke all on function public.submit_project_review(uuid,integer,text) from public, anon;
grant execute on function public.submit_project_review(uuid,integer,text) to authenticated;

alter table public.project_contracts enable row level security;
revoke all on public.project_contracts from anon, authenticated;
grant select on public.project_contracts to authenticated;
grant all on public.project_contracts to service_role;

drop policy if exists "Project members read accepted contracts" on public.project_contracts;
create policy "Project members read accepted contracts"
  on public.project_contracts for select to authenticated
  using (
    exists (
      select 1 from public.client_projects p
      where p.id = project_id
        and (p.user_id = auth.uid() or public.has_role(auth.uid(),'admin'))
    )
  );

-- The accepted quote and its contract are locked together. Revisions require a new quote.
create or replace function public.prevent_accepted_project_quote_edits()
returns trigger language plpgsql set search_path = public
as $$$
begin
  if old.status = 'accepted' and (
    new.project_id is distinct from old.project_id
    or new.total_amount is distinct from old.total_amount
    or new.payment_plan is distinct from old.payment_plan
    or new.scope is distinct from old.scope
    or new.delivery_date is distinct from old.delivery_date
    or new.status is distinct from old.status
  ) then
    raise exception 'An accepted quote is locked. Create a new quote version for changes.';
  end if;
  return new;
end;
$$;
drop trigger if exists prevent_accepted_project_quote_edits on public.project_quotes;
create trigger prevent_accepted_project_quote_edits
before update on public.project_quotes
for each row execute function public.prevent_accepted_project_quote_edits();

-- Acceptance is one transaction: the quote response and immutable contract snapshot
-- either both commit or neither commits.
drop function if exists public.respond_to_project_quote(uuid, boolean);
create or replace function public.respond_to_project_quote(
  p_quote_id uuid,
  p_accept boolean,
  p_terms_accepted boolean default false
) returns public.project_quotes
language plpgsql security definer set search_path = public
as $$$
declare
  v_quote public.project_quotes;
  v_project public.client_projects;
  v_profile public.studio_profile;
  v_version integer;
  v_terms jsonb;
begin
  select q.* into v_quote
  from public.project_quotes q
  join public.client_projects p on p.id = q.project_id
  where q.id = p_quote_id and p.user_id = auth.uid()
  for update of q;

  if not found then raise exception 'Quote not found'; end if;
  if v_quote.status <> 'sent' then raise exception 'Only a sent quote can be accepted or declined'; end if;
  if p_accept and p_terms_accepted is not true then raise exception 'You must confirm agreement to the project terms before accepting this quote'; end if;

  select * into v_project from public.client_projects where id = v_quote.project_id for update;
  if p_accept then
    select * into v_profile from public.studio_profile where id = 1;
    select coalesce(max(version),0) + 1 into v_version
      from public.project_contracts where project_id = v_project.id;

    v_terms := jsonb_build_object(
      'parties', jsonb_build_object(
        'studio', 'MUCHERA ORIGIN (trading name)',
        'studio_contact', coalesce(v_profile.email,''),
        'studio_address', coalesce(v_profile.location,''),
        'customer', v_project.contact_name,
        'customer_email', v_project.contact_email
      ),
      'scope', v_quote.scope,
      'price', jsonb_build_object(
        'total_kes', v_quote.total_amount,
        'payment_plan', v_quote.payment_plan,
        'deposit_kes', case when v_quote.payment_plan = '50_50' then ceil(v_quote.total_amount / 2) else v_quote.total_amount end,
        'balance_kes', case when v_quote.payment_plan = '50_50' then v_quote.total_amount - ceil(v_quote.total_amount / 2) else 0 end
      ),
      'timeline', jsonb_build_object(
        'target_date', v_quote.delivery_date,
        'timing_condition', 'The target date is an estimate and work begins after the required payment and complete materials are received.'
      ),
      'revisions', 'The number of included revision rounds is only what is expressly stated in this accepted quote or agreed in writing in the project chat. Additional work or revisions require a separately accepted quote.',
      'proof_approval', 'The customer must check names, spelling, dates, figures, dimensions and other details on each proof. Production starts only after approval is recorded in the project workspace. Changes after approval may require a new quote. The studio remains responsible for correcting production errors that differ from the approved proof.',
      'cancellation_refunds', 'Before work starts, contact the studio promptly to request cancellation. Any refund will account for work already completed, committed materials, third-party charges and applicable Kenyan consumer law. Once printing or production has started, costs already incurred and completed work may not be refundable. Statutory rights are not limited.',
      'ownership', 'The customer retains ownership of materials they supplied. Rights in specifically listed final deliverables transfer to the customer after all amounts due under this quote are paid, except for pre-existing tools, templates, know-how and third-party licensed assets. Editable/source files are included only where the quote expressly lists them.',
      'portfolio', 'The studio will not publish identifiable customer work in its portfolio without the customer’s separate permission.',
      'disputes', 'Raise concerns through the project chat or the studio contact details so both parties can try to resolve them promptly. Kenyan law applies, subject to mandatory consumer protections.',
      'electronic_acceptance', 'The customer accepts this version by ticking the agreement checkbox and selecting Accept & Pay. The system records the account and timestamp. A later change requires a new quote and a new acceptance.'
    );

    insert into public.project_contracts(
      project_id, quote_id, version, terms_version, business_name, business_address,
      customer_name, customer_email, project_title, scope, total_amount,
      payment_plan, delivery_date, terms_snapshot, accepted_by
    ) values (
      v_project.id, v_quote.id, v_version, 'muchera-project-terms-2026-12',
      'MUCHERA ORIGIN (trading name)', coalesce(v_profile.location,''),
      v_project.contact_name, v_project.contact_email, v_project.title, v_quote.scope,
      v_quote.total_amount, v_quote.payment_plan, v_quote.delivery_date, v_terms, auth.uid()
    );
  end if;

  update public.project_quotes
    set status = case when p_accept then 'accepted' else 'declined' end,
        responded_at = now(), updated_at = now()
    where id = p_quote_id returning * into v_quote;

  insert into public.project_messages(project_id, sender_id, body, kind, metadata)
  values (
    v_project.id, auth.uid(),
    case when p_accept then 'Quote accepted and contract version ' || v_version || ' recorded.' else 'Quote declined by the customer.' end,
    'event',
    jsonb_build_object('event_type', case when p_accept then 'contract_accepted' else 'quote_declined' end, 'quote_id', v_quote.id, 'contract_version', case when p_accept then v_version else null end)
  );

  return v_quote;
end;
$$;
revoke all on function public.respond_to_project_quote(uuid, boolean, boolean) from public, anon;
grant execute on function public.respond_to_project_quote(uuid, boolean, boolean) to authenticated;

-- Activity cards are appended to the same project conversation whenever the quote,
-- verified payment, artwork proof, or project delivery changes.
create or replace function public.append_project_order_event()
returns trigger language plpgsql security definer set search_path = public
as $$$
declare
  v_project_id uuid;
  v_sender uuid;
  v_body text;
  v_kind text;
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
    else return new;
    end if;
  elsif tg_table_name = 'project_payments' then
    if tg_op <> 'UPDATE' or new.status is not distinct from old.status or new.status <> 'paid' then return new; end if;
    v_project_id := new.project_id;
    v_sender := new.created_by;
    v_body := 'Payment confirmed by Safaricom.';
    v_meta := jsonb_build_object('event_type','payment_paid','payment_id',new.id,'quote_id',new.quote_id,'amount',new.amount,'payment_type',new.payment_type,'receipt',new.mpesa_receipt,'paid_at',new.paid_at);
  elsif tg_table_name = 'project_artwork_reviews' then
    v_project_id := new.project_id;
    v_sender := new.created_by;
    if tg_op = 'INSERT' then
      v_body := 'A proof is ready for your review.';
      v_meta := jsonb_build_object('event_type','proof_sent','review_id',new.id,'version',new.version,'file_name',new.file_name,'file_path',new.file_path);
    elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
      v_body := case when new.status = 'approved' then 'The customer approved the proof.' else 'The customer requested changes to the proof.' end;
      v_meta := jsonb_build_object('event_type',new.status,'review_id',new.id,'version',new.version,'comment',new.client_comment);
    else return new;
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
    else return new;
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
$$;

drop trigger if exists project_quote_order_events on public.project_quotes;
create trigger project_quote_order_events
after insert or update of status on public.project_quotes
for each row execute function public.append_project_order_event();

create or replace function public.sync_project_status_from_quote()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'sent' then
    update public.client_projects
      set status = 'quoted'
      where id = new.project_id and status in ('submitted','reviewing');
  end if;
  return new;
end;
$$;
drop trigger if exists sync_project_status_from_quote on public.project_quotes;
create trigger sync_project_status_from_quote
after insert or update of status on public.project_quotes
for each row execute function public.sync_project_status_from_quote();

drop trigger if exists project_payment_order_events on public.project_payments;
create trigger project_payment_order_events
after update of status on public.project_payments
for each row execute function public.append_project_order_event();

create or replace function public.sync_project_status_from_payment()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'paid' and new.status is distinct from old.status then
    update public.client_projects
      set status = 'in_progress'
      where id = new.project_id and status in ('submitted','reviewing','quoted');
  end if;
  return new;
end;
$$;
drop trigger if exists sync_project_status_from_payment on public.project_payments;
create trigger sync_project_status_from_payment
after update of status on public.project_payments
for each row execute function public.sync_project_status_from_payment();

drop trigger if exists project_artwork_order_events on public.project_artwork_reviews;
create trigger project_artwork_order_events
after insert or update of status on public.project_artwork_reviews
for each row execute function public.append_project_order_event();

-- File attachments are first-class chat entries, with the private storage path retained as metadata.
create or replace function public.append_project_file_message()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.project_messages(project_id,sender_id,body,kind,metadata)
  values (
    new.project_id, new.uploaded_by, 'Shared a file: ' || new.file_name, 'file',
    jsonb_build_object(
      'file_id',new.id,'file_name',new.file_name,'storage_path',new.storage_path,
      'mime_type',new.mime_type,'size_bytes',new.size_bytes
    )
  );
  return new;
end;
$$;
drop trigger if exists project_file_chat_message on public.project_files;
create trigger project_file_chat_message
after insert on public.project_files
for each row execute function public.append_project_file_message();

-- Keep the project progress header in sync with the proof decision.
create or replace function public.sync_project_status_from_artwork()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.client_projects
      set status = 'client_review'
      where id = new.project_id
        and status in ('submitted','reviewing','quoted','in_progress','approved');
  elsif new.status = 'changes_requested' and new.status is distinct from old.status then
    update public.client_projects
      set status = 'in_progress'
      where id = new.project_id and status in ('client_review','approved');
  elsif new.status = 'approved' and new.status is distinct from old.status then
    update public.client_projects
      set status = 'approved'
      where id = new.project_id and status = 'client_review';
  end if;
  return new;
end;
$$;

drop trigger if exists sync_project_status_from_artwork on public.project_artwork_reviews;
create trigger sync_project_status_from_artwork
after insert or update of status on public.project_artwork_reviews
for each row execute function public.sync_project_status_from_artwork();

drop trigger if exists client_project_order_events on public.client_projects;
create trigger client_project_order_events
after insert or update of status on public.client_projects
for each row execute function public.append_project_order_event();

commit;
