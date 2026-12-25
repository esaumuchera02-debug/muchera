-- Itemized Muchera Connect quotations with server-side total validation.
-- Legacy quotes retain an empty line_items array and remain readable.

begin;

alter table public.project_quotes
  add column if not exists line_items jsonb not null default '[]'::jsonb;

create or replace function public.validate_project_quote_line_items()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_item jsonb;
  v_description text;
  v_quantity numeric;
  v_unit_price numeric;
  v_total numeric := 0;
begin
  if jsonb_typeof(new.line_items) <> 'array' then
    raise exception 'Quote items must be a JSON array';
  end if;
  if jsonb_array_length(new.line_items) > 30 then
    raise exception 'A quote can contain at most 30 line items';
  end if;
  if tg_op = 'INSERT' and jsonb_array_length(new.line_items) = 0 then
    raise exception 'New quotes must include at least one itemized line';
  end if;

  for v_item in select value from jsonb_array_elements(new.line_items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Each quote item must be an object';
    end if;
    v_description := btrim(coalesce(v_item->>'description',''));
    v_quantity := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price')::numeric;

    if v_quantity is null or v_unit_price is null then
      raise exception 'Quote item quantity and rate are required';
    end if;
    if char_length(v_description) not between 1 and 180 then
      raise exception 'Quote item descriptions must contain 1 to 180 characters';
    end if;
    if v_quantity <> trunc(v_quantity) or v_quantity < 1 or v_quantity > 100000 then
      raise exception 'Quote item quantities must be whole numbers between 1 and 100000';
    end if;
    if v_unit_price <> trunc(v_unit_price) or v_unit_price < 1 or v_unit_price > 100000000 then
      raise exception 'Quote item rates must be positive whole numbers';
    end if;
    v_total := v_total + (v_quantity * v_unit_price);
  end loop;

  -- Empty arrays are accepted only for legacy rows. New UI quotes always submit items.
  if jsonb_array_length(new.line_items) > 0 and v_total <> new.total_amount then
    raise exception 'The quote total must equal the sum of quantity multiplied by rate';
  end if;
  if v_total > 1000000000 then
    raise exception 'The quote total exceeds the supported limit';
  end if;
  return new;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    raise exception 'Quote item quantities and rates must be valid whole numbers';
end;
$$;

drop trigger if exists validate_project_quote_line_items on public.project_quotes;
create trigger validate_project_quote_line_items
before insert or update of line_items, total_amount on public.project_quotes
for each row execute function public.validate_project_quote_line_items();

-- Preserve item descriptions and pricing in the immutable accepted contract snapshot.
create or replace function public.snapshot_project_quote_line_items()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_line_items jsonb;
begin
  select coalesce(line_items, '[]'::jsonb) into v_line_items
    from public.project_quotes where id = new.quote_id;
  if not found then
    raise exception 'The quote for this contract could not be found';
  end if;
  new.terms_snapshot := jsonb_set(
    coalesce(new.terms_snapshot, '{}'::jsonb),
    '{line_items}',
    v_line_items,
    true
  );
  return new;
end;
$$;

drop trigger if exists snapshot_project_quote_line_items on public.project_contracts;
create trigger snapshot_project_quote_line_items
before insert on public.project_contracts
for each row execute function public.snapshot_project_quote_line_items();

create or replace function public.prevent_accepted_project_quote_edits()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.status = 'accepted' and (
    new.project_id is distinct from old.project_id
    or new.total_amount is distinct from old.total_amount
    or new.payment_plan is distinct from old.payment_plan
    or new.scope is distinct from old.scope
    or new.line_items is distinct from old.line_items
    or new.delivery_date is distinct from old.delivery_date
    or new.status is distinct from old.status
  ) then
    raise exception 'An accepted quote is locked. Create a new quote version for changes.';
  end if;
  return new;
end;
$$;

commit;
