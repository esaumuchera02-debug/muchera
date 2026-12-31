-- Keep portfolio uploads private. Public access is granted only to media
-- referenced by a published portfolio project; drafts remain admin-only.
update public.portfolio_projects
set image_url = regexp_replace(
  image_url,
  '^https?://[^/]+/storage/v1/object/public/portfolio-media/',
  ''
)
where image_url ~ '^https?://[^/]+/storage/v1/object/public/portfolio-media/';

update public.portfolio_projects
set video_url = regexp_replace(
  video_url,
  '^https?://[^/]+/storage/v1/object/public/portfolio-media/',
  ''
)
where video_url ~ '^https?://[^/]+/storage/v1/object/public/portfolio-media/';

update storage.buckets
set public = false
where id = 'portfolio-media';

drop policy if exists "Public can view portfolio media" on storage.objects;
drop policy if exists "Public can view published portfolio media" on storage.objects;

create policy "Public can view published portfolio media"
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'portfolio-media'
  and (
    public.has_role(auth.uid(), 'admin')
    or exists (
      select 1
      from public.portfolio_projects project
      where project.is_published = true
        and (
          project.image_url = storage.objects.name
          or project.video_url = storage.objects.name
        )
    )
  )
);
