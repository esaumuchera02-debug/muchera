-- Make private delivery storage enforce the same release gate as the project status.
-- Existing SELECT policies for this bucket are replaced so a staged delivery path
-- cannot be signed by a client before approval and verified settlement.

begin;

do $policy_cleanup$
declare
  v_policy record;
begin
  for v_policy in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and cmd = 'SELECT'
      and (
        coalesce(qual,'') ilike '%project-deliveries%'
        or coalesce(with_check,'') ilike '%project-deliveries%'
      )
  loop
    execute format('drop policy if exists %I on storage.objects', v_policy.policyname);
  end loop;
end;
$policy_cleanup$;

create policy "Studio admins read project delivery storage"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'project-deliveries'
  and public.has_role((select auth.uid()), 'admin'::public.app_role)
);

create policy "Project owners read shared artwork proofs"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'project-deliveries'
  and exists (
    select 1
    from public.project_artwork_reviews r
    join public.client_projects p on p.id = r.project_id
    where p.user_id = (select auth.uid())
      and r.file_path = storage.objects.name
  )
);

create policy "Project owners read verified final delivery files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'project-deliveries'
  and exists (
    select 1
    from public.client_projects p
    join lateral jsonb_array_elements(coalesce(p.delivery_files, '[]'::jsonb)) f(value) on true
    join public.project_quotes q
      on q.project_id = p.id and q.status = 'accepted'
    where p.user_id = (select auth.uid())
      and p.status = 'delivered'
      and f.value ->> 'path' = storage.objects.name
      and (
        (
          q.payment_plan = 'full_upfront'
          and exists (
            select 1 from public.project_payments pay
            where pay.project_id = p.id and pay.quote_id = q.id
              and pay.payment_type = 'full' and pay.status = 'paid'
          )
        )
        or
        (
          q.payment_plan = '50_50'
          and exists (
            select 1 from public.project_payments pay
            where pay.project_id = p.id and pay.quote_id = q.id
              and pay.payment_type = 'deposit' and pay.status = 'paid'
          )
          and exists (
            select 1 from public.project_payments pay
            where pay.project_id = p.id and pay.quote_id = q.id
              and pay.payment_type = 'balance' and pay.status = 'paid'
          )
        )
      )
  )
);

commit;
