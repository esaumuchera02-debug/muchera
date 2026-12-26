-- Prevent direct authenticated inserts from forging support-ticket chronology.
-- The trigger is authoritative even when a caller bypasses the server action.
begin;

create or replace function public.enforce_client_support_ticket_timestamps()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $function$
begin
  if tg_op = 'INSERT' then
    new.created_at := statement_timestamp();
    new.updated_at := new.created_at;
  else
    -- Creation time is immutable; updates always use the database clock.
    new.created_at := old.created_at;
    new.updated_at := statement_timestamp();
  end if;
  return new;
end;
$function$;

drop trigger if exists client_support_ticket_server_timestamps
  on public.client_support_tickets;

create trigger client_support_ticket_server_timestamps
before insert or update on public.client_support_tickets
for each row
execute function public.enforce_client_support_ticket_timestamps();

commit;

-- Verification: the timestamp trigger must cover inserts and updates.
select trigger_name, event_manipulation, action_timing
from information_schema.triggers
where trigger_schema = 'public'
  and event_object_table = 'client_support_tickets'
  and trigger_name = 'client_support_ticket_server_timestamps'
order by event_manipulation;
