-- Keep the database's project-service and creative-payment allowlists aligned
-- with the current service catalogue and client-side payment options.

begin;

-- The application now supports the upfront payment preference. Preserve all
-- existing options while allowing the current value.
alter table public.client_projects
  drop constraint if exists client_projects_payment_preference_check;

alter table public.client_projects
  add constraint client_projects_payment_preference_check
  check (payment_preference in ('discuss', 'direct', 'upfront', 'escrow', 'upwork', 'fiverr'));

-- Allow all current catalogue services, including the six newer services.
create or replace function public.validate_client_project()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  f jsonb;
begin
  if char_length(trim(new.title)) not between 3 and 120
    or char_length(trim(new.description)) not between 15 and 6000
    or char_length(trim(new.contact_name)) not between 2 and 120
    or char_length(new.contact_email) > 254
    or new.contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or char_length(new.progress_note) > 3000 then
    raise exception 'Invalid project details';
  end if;

  if new.service_slug not in (
    'logo-design', 'brand-identity', 'flyers-and-posters', 'business-cards',
    'wedding-invitations', 'menus', 'company-profiles', 'social-media-graphics',
    'website-design-development', 'roll-up-banners',
    'book-printing-and-binding', 'training-manuals', 'church-hymn-books-printing',
    'coffee-table-books', 'print-bundles-and-packages',
    'roll-up-banner-printing', 'bulk-photocopy-and-printing', 'business-card-printing',
    'flyer-printing', 'poster-printing', 'colour-printing', 'document-printing',
    'wedding-card-printing', 'lamination', 'custom-printing', 'reels-editing',
    'tiktok-video-editing', 'youtube-video-editing', 'youtube-editing', 'promotional-videos',
    'b-roll-editing', 'video-advertisements', 'short-form-content-editing',
    'bulk-printing', 'bulk-photocopying', 'photocopying', 'a3-printing',
    'photo-printing', 'envelopes', 'certificates', 'letterheads', 'brochures',
    'campaign-printing', 'corporate-branding', 'stickers-labels'
  ) then
    raise exception 'Unknown studio service';
  end if;

  if jsonb_typeof(new.delivery_files) <> 'array'
    or jsonb_array_length(new.delivery_files) > 10 then
    raise exception 'Invalid delivery files';
  end if;

  for f in select value from jsonb_array_elements(new.delivery_files) loop
    if jsonb_typeof(f) <> 'object'
      or coalesce(f->>'path', '') not like new.id::text || '/%'
      or char_length(coalesce(f->>'name', '')) not between 1 and 180
      or coalesce(f->>'path', '') ~ '(\.\.|[[:space:]])' then
      raise exception 'Invalid delivery file';
    end if;
  end loop;

  if new.status = 'delivered'
    and jsonb_array_length(new.delivery_files) = 0
    and char_length(trim(new.progress_note)) < 3 then
    raise exception 'Add delivery files or a delivery confirmation';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- Keep the existing legacy slugs while adding every current Design and Motion
-- service that offers a selectable payment preference.
create or replace function public.validate_project_payment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.payment_stage <> 'not_agreed' then
    raise exception 'Only the studio can record payments';
  end if;

  if new.payment_preference <> 'discuss'
    and new.service_slug not in (
      'logo-design', 'brand-identity',
      'business-card-design', 'poster-and-flyer-design', 'brochure-design',
      'social-media-design', 'banner-design', 'roll-up-banner-design',
      'packaging-design', 'video-editing', 'reels-editing',
      'tiktok-video-editing', 'youtube-editing', 'motion-graphics',
      'logo-animation', 'promotional-video-editing',
      'flyers-and-posters', 'business-cards', 'wedding-invitations',
      'menus', 'company-profiles', 'social-media-graphics',
      'website-design-development', 'roll-up-banners',
      'promotional-videos', 'b-roll-editing', 'video-advertisements',
      'short-form-content-editing'
    ) then
    raise exception 'Creative payment preferences apply to design and motion projects';
  end if;

  return new;
end;
$$;

commit;
