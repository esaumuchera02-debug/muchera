# Lovable Cloud setup: formal project quotations

This is a deployment prerequisite, not an application migration. Apply it through Lovable Cloud's database editor so the managed schema and generated Supabase types remain in sync. Do not enable live M-PESA calls as part of this step.

## 1. Create the quotation table

```sql
create table if not exists public.project_quotes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects(id) on delete cascade,
  total_amount numeric(12,2) not null check (total_amount > 0),
  payment_plan text not null check (payment_plan in ('50_50', 'full_upfront')),
  scope text not null check (length(trim(scope)) >= 10),
  delivery_date date,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'declined', 'superseded')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  responded_at timestamptz,
  constraint project_quotes_amount_whole_shillings
    check (total_amount = round(total_amount, 0))
);

create index if not exists project_quotes_project_created_idx
  on public.project_quotes(project_id, created_at desc);

alter table public.project_quotes enable row level security;

-- Studio admins can manage quotes. Client users can read quotes for their own projects.
create policy "Studio admins manage project quotes"
  on public.project_quotes for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Clients read own project quotes"
  on public.project_quotes for select to authenticated
  using (
    exists (
      select 1 from public.client_projects p
      where p.id = project_quotes.project_id
        and p.user_id = auth.uid()
    )
  );
```

## 2. Allow clients to accept or decline safely

Clients must not be given direct UPDATE permission on quote amount, scope, payment plan or status. Use this narrowly scoped function instead:

```sql
create or replace function public.respond_to_project_quote(
  p_quote_id uuid,
  p_accept boolean
)
returns public.project_quotes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.project_quotes;
begin
  select q.* into v_quote
  from public.project_quotes q
  join public.client_projects p on p.id = q.project_id
  where q.id = p_quote_id
    and p.user_id = auth.uid()
  for update of q;

  if not found then
    raise exception 'Quote not found';
  end if;

  if v_quote.status <> 'sent' then
    raise exception 'Only a sent quote can be accepted or declined';
  end if;

  update public.project_quotes
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now(),
      updated_at = now()
  where id = p_quote_id
  returning * into v_quote;

  return v_quote;
end;
$$;

revoke all on function public.respond_to_project_quote(uuid, boolean) from public;
grant execute on function public.respond_to_project_quote(uuid, boolean) to authenticated;
```

## 3. Required checks

- Confirm `client_projects` has `contact_phone` (E.164-style Kenyan number, e.g. 2547XXXXXXXX) and authenticated project submission is allowed under the existing owner-only insert policy.
- Ensure clients have SELECT only on their own `client_projects` and quotes; admins retain their existing `has_role` access.
- Ensure the quote table has no anonymous/public policies.
- Regenerate the Supabase database types in Lovable Cloud and commit the generated type changes.
- Verify an ordinary signed-in client cannot create or edit a quote directly, cannot read another client's quote, and can respond only to a quote belonging to their own project.
- Verify an admin can create a draft, send it by changing status to `sent` and setting `sent_at`, and revise a draft before sending.
- Do not store Daraja credentials in the database or browser. Do not trigger STK Push until the separate payment transaction table, callback verification, idempotency and reconciliation are implemented.
