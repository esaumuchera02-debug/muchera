-- Assign artwork versions inside a locked project transaction.
-- This prevents simultaneous uploads from choosing the same version number.
create or replace function public.create_project_artwork_review(
  p_project_id uuid,
  p_file_path text,
  p_file_name text
) returns table(id uuid, version integer, status text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.client_projects%rowtype;
  v_version integer;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only the studio can share artwork for approval';
  end if;
  if p_file_path is null or length(p_file_path) > 300
     or p_file_name is null or length(trim(p_file_name)) not between 1 and 180 then
    raise exception 'Invalid artwork file details';
  end if;

  select * into v_project
  from public.client_projects
  where client_projects.id = p_project_id
  for update;

  if not found then
    raise exception 'Project not found';
  end if;
  if v_project.status <> 'in_progress' then
    raise exception 'Confirm the agreed payment and move this project to In progress before sharing a proof';
  end if;

  select coalesce(max(r.version), 0) + 1 into v_version
  from public.project_artwork_reviews r
  where r.project_id = p_project_id;

  return query
  insert into public.project_artwork_reviews (
    project_id, version, file_path, file_name, created_by
  ) values (
    p_project_id, v_version, p_file_path, trim(p_file_name), auth.uid()
  )
  returning project_artwork_reviews.id, project_artwork_reviews.version, project_artwork_reviews.status;
end;
$$;

revoke all on function public.create_project_artwork_review(uuid,text,text) from public, anon;
grant execute on function public.create_project_artwork_review(uuid,text,text) to authenticated;
