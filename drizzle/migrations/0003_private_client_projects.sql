CREATE TABLE public.client_projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 title text NOT NULL,
 description text NOT NULL,
 service_slug text NOT NULL,
 contact_name text NOT NULL,
 contact_email text NOT NULL,
 status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','reviewing','in_progress','client_review','delivered')),
 progress_note text NOT NULL DEFAULT '',
 delivery_files jsonb NOT NULL DEFAULT '[]'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.client_projects TO authenticated;
GRANT INSERT (user_id,title,description,service_slug,contact_name,contact_email) ON public.client_projects TO authenticated;
GRANT UPDATE (status,progress_note,delivery_files) ON public.client_projects TO authenticated;
GRANT ALL ON public.client_projects TO service_role;
ALTER TABLE public.client_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and studio read projects" ON public.client_projects FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Clients submit own projects" ON public.client_projects FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND status = 'submitted' AND progress_note = '' AND delivery_files = '[]'::jsonb);
CREATE POLICY "Studio updates project progress" ON public.client_projects FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX client_projects_user_created_idx ON public.client_projects(user_id,created_at DESC);
CREATE INDEX client_projects_created_idx ON public.client_projects(created_at DESC);
CREATE TABLE public.project_updates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
 status text NOT NULL,
 note text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.project_updates TO authenticated;
GRANT ALL ON public.project_updates TO service_role;
ALTER TABLE public.project_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Project owners and studio read updates" ON public.project_updates FOR SELECT TO authenticated USING (project_id IN (SELECT id FROM public.client_projects WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX project_updates_project_created_idx ON public.project_updates(project_id,created_at DESC);
CREATE FUNCTION public.validate_client_project() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE f jsonb;
BEGIN
 IF char_length(trim(NEW.title)) NOT BETWEEN 3 AND 120 OR char_length(trim(NEW.description)) NOT BETWEEN 15 AND 6000 OR char_length(trim(NEW.contact_name)) NOT BETWEEN 2 AND 120 OR char_length(NEW.contact_email) > 254 OR NEW.contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR char_length(NEW.progress_note) > 3000 THEN RAISE EXCEPTION 'Invalid project details'; END IF;
 IF NEW.service_slug NOT IN ('logo-design','brand-identity','flyers-and-posters','business-cards','wedding-invitations','menus','company-profiles','social-media-graphics','roll-up-banners','roll-up-banner-printing','bulk-photocopy-and-printing','business-card-printing','flyer-printing','poster-printing','colour-printing','document-printing','wedding-card-printing','lamination','custom-printing','reels-editing','tiktok-video-editing','youtube-editing','promotional-videos','b-roll-editing','video-advertisements','short-form-content-editing','bulk-printing','bulk-photocopying','photocopying','a3-printing','photo-printing','envelopes','certificates','letterheads','brochures','campaign-printing','corporate-branding','stickers-labels') THEN RAISE EXCEPTION 'Unknown studio service'; END IF;
 IF jsonb_typeof(NEW.delivery_files) <> 'array' OR jsonb_array_length(NEW.delivery_files) > 10 THEN RAISE EXCEPTION 'Invalid delivery files'; END IF;
 FOR f IN SELECT value FROM jsonb_array_elements(NEW.delivery_files) LOOP
  IF jsonb_typeof(f) <> 'object' OR coalesce(f->>'path','') NOT LIKE NEW.id::text || '/%' OR char_length(coalesce(f->>'name','')) NOT BETWEEN 1 AND 180 OR coalesce(f->>'path','') ~ '(\.\.|[[:space:]])' THEN RAISE EXCEPTION 'Invalid delivery file'; END IF;
 END LOOP;
 IF NEW.status = 'delivered' AND jsonb_array_length(NEW.delivery_files) = 0 AND char_length(trim(NEW.progress_note)) < 3 THEN RAISE EXCEPTION 'Add delivery files or a delivery confirmation'; END IF;
 NEW.updated_at := now();
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_client_project() FROM public,anon,authenticated;
CREATE TRIGGER validate_client_project BEFORE INSERT OR UPDATE ON public.client_projects FOR EACH ROW EXECUTE FUNCTION public.validate_client_project();
CREATE FUNCTION public.record_project_update() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF TG_OP = 'INSERT' THEN
  INSERT INTO public.project_updates(project_id,status,note) VALUES(NEW.id,NEW.status,'Brief submitted to the studio. Scope, pricing and delivery timing await confirmation.');
 ELSIF NEW.status IS DISTINCT FROM OLD.status OR NEW.progress_note IS DISTINCT FROM OLD.progress_note OR NEW.delivery_files IS DISTINCT FROM OLD.delivery_files THEN
  INSERT INTO public.project_updates(project_id,status,note) VALUES(NEW.id,NEW.status,NEW.progress_note);
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.record_project_update() FROM public,anon,authenticated;
CREATE TRIGGER record_project_update AFTER INSERT OR UPDATE ON public.client_projects FOR EACH ROW EXECUTE FUNCTION public.record_project_update();
CREATE POLICY "Private project deliveries read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'project-deliveries' AND ((select public.has_role((select auth.uid()), 'admin')) OR EXISTS (SELECT 1 FROM public.client_projects p WHERE p.user_id = (select auth.uid()) AND p.delivery_files @> jsonb_build_array(jsonb_build_object('path',name)))));
CREATE POLICY "Studio uploads project deliveries" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'project-deliveries' AND (select public.has_role((select auth.uid()), 'admin')) AND split_part(name,'/',1) IN (SELECT id::text FROM public.client_projects));
CREATE POLICY "Studio removes project deliveries" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'project-deliveries' AND (select public.has_role((select auth.uid()), 'admin')));