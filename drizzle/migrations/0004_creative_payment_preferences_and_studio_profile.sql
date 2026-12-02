ALTER TABLE public.client_projects ADD COLUMN payment_preference text NOT NULL DEFAULT 'discuss' CHECK (payment_preference IN ('discuss','direct','escrow','upwork','fiverr')), ADD COLUMN payment_stage text NOT NULL DEFAULT 'not_agreed' CHECK (payment_stage IN ('not_agreed','awaiting_funding','funded','final_due','settled'));
GRANT INSERT (payment_preference) ON public.client_projects TO authenticated;
GRANT UPDATE (payment_stage) ON public.client_projects TO authenticated;
CREATE FUNCTION public.validate_project_payment() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
IF TG_OP = 'INSERT' AND NEW.payment_stage <> 'not_agreed' THEN RAISE EXCEPTION 'Only the studio can record payments'; END IF;
IF NEW.payment_preference <> 'discuss' AND NEW.service_slug NOT IN ('logo-design','brand-identity','business-card-design','poster-and-flyer-design','brochure-design','social-media-design','banner-design','roll-up-banner-design','packaging-design','video-editing','reels-editing','tiktok-video-editing','youtube-editing','motion-graphics','logo-animation','promotional-video-editing') THEN RAISE EXCEPTION 'Creative payment preferences apply to design and motion projects'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER validate_project_payment BEFORE INSERT OR UPDATE ON public.client_projects FOR EACH ROW EXECUTE FUNCTION public.validate_project_payment();
CREATE TABLE public.studio_profile (id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1), email text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', whatsapp_number text NOT NULL DEFAULT '', location text NOT NULL DEFAULT '', hours text NOT NULL DEFAULT '', delivery_zones text[] NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.studio_profile TO anon, authenticated;
GRANT UPDATE ON public.studio_profile TO authenticated;
GRANT ALL ON public.studio_profile TO service_role;
ALTER TABLE public.studio_profile ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public studio details" ON public.studio_profile FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Studio edits profile" ON public.studio_profile FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.studio_profile(id,email,phone,whatsapp_number,location) VALUES (1,'mucheramodani@outlook.com','+254 769 938 095','254769938095','Ngara, Nairobi, Kenya');
CREATE FUNCTION public.validate_studio_profile() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
IF length(NEW.email)>254 OR NEW.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR length(NEW.phone)>30 OR NEW.whatsapp_number !~ '^[0-9]{7,15}$' OR length(NEW.location)>300 OR length(NEW.hours)>1000 OR cardinality(NEW.delivery_zones)>30 THEN RAISE EXCEPTION 'Invalid studio profile details'; END IF;
IF EXISTS (SELECT 1 FROM unnest(NEW.delivery_zones) zone WHERE length(zone)>100 OR length(trim(zone))=0) THEN RAISE EXCEPTION 'Invalid delivery zone'; END IF;
NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER validate_studio_profile BEFORE UPDATE ON public.studio_profile FOR EACH ROW EXECUTE FUNCTION public.validate_studio_profile();
CREATE FUNCTION public.notify_project_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ BEGIN
IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status OR NEW.progress_note IS DISTINCT FROM OLD.progress_note OR NEW.delivery_files IS DISTINCT FROM OLD.delivery_files OR NEW.payment_stage IS DISTINCT FROM OLD.payment_stage THEN
PERFORM realtime.send('{}'::jsonb,'project-updated','project:' || NEW.id::text,true);
END IF; RETURN NEW; END $$;
CREATE TRIGGER notify_project_change AFTER INSERT OR UPDATE ON public.client_projects FOR EACH ROW EXECUTE FUNCTION public.notify_project_change();
CREATE POLICY "Clients receive own project notifications" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic() IN (SELECT 'project:' || id::text FROM public.client_projects WHERE user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'))));