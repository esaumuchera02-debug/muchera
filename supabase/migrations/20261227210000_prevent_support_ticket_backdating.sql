-- Support-ticket timestamps are server-owned audit fields.
-- Clients and admins cannot backdate or rewrite the original submission time.
begin;

create or replace function public.set_client_support_ticket_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
begin
  if tg_op = 'INSERT' then
    new.created_at := clock_timestamp();
    new.updated_at := new.created_at;
  else
    new.created_at := old.created_at;
    new.updated_at := clock_timestamp();
  end if;
  return new;
end;
$function$;

drop trigger if exists client_support_ticket_updated_at on public.client_support_tickets;
create trigger client_support_ticket_updated_at
before insert or update on public.client_support_tickets
for each row execute function public.set_client_support_ticket_updated_at();

commit;

-- Verification: this trigger must cover both inserts and updates.
select
  trigger_name,
  event_manipulation,
  action_timing
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table = 'client_support_tickets'
  and trigger_name = 'client_support_ticket_updated_at'
order by event_manipulation;
