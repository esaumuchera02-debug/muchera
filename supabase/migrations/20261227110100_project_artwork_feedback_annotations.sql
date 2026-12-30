-- Per-version proof feedback with optional image coordinates or video timestamps.
begin;

create table if not exists public.project_artwork_feedback (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.project_artwork_reviews(id) on delete cascade,
  project_id uuid not null references public.client_projects(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete restrict,
  body text not null check (char_length(btrim(body)) between 1 and 1200),
  timestamp_seconds integer check (timestamp_seconds is null or timestamp_seconds >= 0),
  x_percent numeric(5,2) check (x_percent is null or x_percent between 0 and 100),
  y_percent numeric(5,2) check (y_percent is null or y_percent between 0 and 100),
  created_at timestamptz not null default now(),
  constraint project_artwork_feedback_coordinates_pair check ((x_percent is null) = (y_percent is null))
);

create index if not exists project_artwork_feedback_review_created_idx
  on public.project_artwork_feedback(review_id, created_at);

alter table public.project_artwork_feedback enable row level security;
revoke all on public.project_artwork_feedback from anon, authenticated;
grant select on public.project_artwork_feedback to authenticated;
grant all on public.project_artwork_feedback to service_role;

drop policy if exists "Project members read proof feedback" on public.project_artwork_feedback;
create policy "Project members read proof feedback"
  on public.project_artwork_feedback for select to authenticated
  using (
    exists (
      select 1 from public.client_projects p
      where p.id = project_id
        and (p.user_id = auth.uid() or public.has_role(auth.uid(),'admin'))
    )
  );

create or replace function public.add_project_artwork_feedback(
  p_review_id uuid,
  p_body text,
  p_timestamp_seconds integer default null,
  p_x_percent numeric default null,
  p_y_percent numeric default null
) returns public.project_artwork_feedback
language plpgsql security definer set search_path = pg_catalog, public
as $function$
declare
  v_project_id uuid;
  v_feedback public.project_artwork_feedback;
begin
  if auth.uid() is null then raise exception 'Sign in to leave proof feedback'; end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 1200 then raise exception 'Feedback must be between 1 and 1,200 characters'; end if;
  if p_timestamp_seconds is not null and p_timestamp_seconds < 0 then raise exception 'Invalid video timestamp'; end if;
  if (p_x_percent is null) <> (p_y_percent is null)
     or p_x_percent < 0 or p_x_percent > 100
     or p_y_percent < 0 or p_y_percent > 100 then
    raise exception 'Invalid proof annotation position';
  end if;

  select r.project_id into v_project_id
  from public.project_artwork_reviews r
  join public.client_projects p on p.id = r.project_id
  where r.id = p_review_id
    and p.user_id = auth.uid()
    and r.status = 'pending';

  if v_project_id is null then raise exception 'This proof is no longer open for feedback'; end if;

  insert into public.project_artwork_feedback(
    review_id, project_id, author_id, body, timestamp_seconds, x_percent, y_percent
  ) values (
    p_review_id, v_project_id, auth.uid(), trim(p_body), p_timestamp_seconds, p_x_percent, p_y_percent
  ) returning * into v_feedback;

  perform public.create_user_notification(admin.user_id,
    'New proof feedback',
    'The client left feedback on a proof. Open the project workspace to review it.',
    '/projects/' || v_project_id::text, 'artwork_feedback', v_feedback.id)
  from public.user_roles admin where admin.role = 'admin';

  return v_feedback;
end;
$function$;

revoke all on function public.add_project_artwork_feedback(uuid,text,integer,numeric,numeric) from public, anon;
grant execute on function public.add_project_artwork_feedback(uuid,text,integer,numeric,numeric) to authenticated;

commit;
