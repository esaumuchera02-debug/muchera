-- Enforce the final delivery gate in the database, not only in the client UI.
-- A project can be marked delivered only after an approved proof and every
-- payment stage on its accepted quote has been provider-verified as paid.

begin;

create or replace function public.guard_project_delivery_release()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_quote public.project_quotes%rowtype;
  v_has_full boolean := false;
  v_has_deposit boolean := false;
  v_has_balance boolean := false;
begin
  if new.status = 'delivered' and old.status is distinct from 'delivered' then
    if old.status <> 'approved' then
      raise exception 'Approve the final proof before releasing delivery files';
    end if;

    select q.* into v_quote
    from public.project_quotes q
    where q.project_id = new.id and q.status = 'accepted'
    order by q.responded_at desc nulls last, q.created_at desc
    limit 1;

    if not found then
      raise exception 'An accepted quote is required before final delivery';
    end if;

    select
      coalesce(bool_or(p.payment_type = 'full'), false),
      coalesce(bool_or(p.payment_type = 'deposit'), false),
      coalesce(bool_or(p.payment_type = 'balance'), false)
    into v_has_full, v_has_deposit, v_has_balance
    from public.project_payments p
    where p.project_id = new.id
      and p.quote_id = v_quote.id
      and p.status = 'paid';

    if v_quote.payment_plan = 'full_upfront' and not v_has_full then
      raise exception 'The full invoice must be verified as paid before delivery';
    end if;

    if v_quote.payment_plan = '50_50' and not (v_has_deposit and v_has_balance) then
      raise exception 'The deposit and final balance must both be verified as paid before delivery';
    end if;

    if jsonb_array_length(coalesce(new.delivery_files, '[]'::jsonb)) = 0 then
      raise exception 'Add at least one final delivery file before completing the project';
    end if;
  end if;

  return new;
end;
$function$;

drop trigger if exists guard_project_delivery_release on public.client_projects;
create trigger guard_project_delivery_release
before update of status, delivery_files on public.client_projects
for each row
when (new.status = 'delivered' and old.status is distinct from 'delivered')
execute function public.guard_project_delivery_release();

revoke all on function public.guard_project_delivery_release() from public, anon, authenticated;

commit;
