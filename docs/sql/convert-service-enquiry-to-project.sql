-- Convert a public service enquiry into a private project only when its email
-- belongs to an existing, email-verified client account.
ALTER TABLE public.service_enquiries
  ADD COLUMN IF NOT EXISTS converted_project_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'service_enquiries_converted_project_id_fkey'
      AND conrelid = 'public.service_enquiries'::regclass
  ) THEN
    ALTER TABLE public.service_enquiries
      ADD CONSTRAINT service_enquiries_converted_project_id_fkey
      FOREIGN KEY (converted_project_id)
      REFERENCES public.client_projects(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.convert_service_enquiry_to_project(p_enquiry_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_enquiry public.service_enquiries%ROWTYPE;
  v_user_id uuid;
  v_project_id uuid;
  v_title text;
  v_description text;
  v_payment_preference text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only the studio can convert service enquiries';
  END IF;

  SELECT * INTO v_enquiry
  FROM public.service_enquiries
  WHERE id = p_enquiry_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service enquiry not found';
  END IF;

  IF v_enquiry.converted_project_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'project_id', v_enquiry.converted_project_id,
      'already_converted', true,
      'contact_email', v_enquiry.email,
      'contact_name', v_enquiry.customer_name,
      'title', v_enquiry.service_name
    );
  END IF;

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(v_enquiry.email)
    AND email_confirmed_at IS NOT NULL
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'The client must create an account and verify this email address before this enquiry can become a private project.';
  END IF;

  -- A verified studio/admin account is not a client account. Never assign
  -- converted client work to an administrator, even if the email matches.
  IF public.has_role(v_user_id, 'admin') THEN
    RAISE EXCEPTION 'This enquiry email belongs to a studio administrator. Ask the client to register and verify their own email address before conversion.';
  END IF;

  v_title := left(trim(v_enquiry.service_name), 120);
  v_description := left(
    'Original service enquiry: ' || v_enquiry.id::text || E'\n\n' ||
    'Department: ' || v_enquiry.department || E'\n' ||
    'Service: ' || v_enquiry.service_name || E'\n\n' ||
    'Original brief details:' || E'\n' || coalesce(v_enquiry.details::text, '{}'),
    5900
  );

  v_payment_preference := coalesce(v_enquiry.details->>'paymentPreference', 'discuss');
  IF v_payment_preference NOT IN ('discuss', 'direct', 'escrow', 'upwork', 'fiverr') THEN
    v_payment_preference := 'discuss';
  END IF;
  IF v_payment_preference <> 'discuss'
    AND v_enquiry.service_slug NOT IN (
      'logo-design','brand-identity','business-card-design','poster-and-flyer-design',
      'brochure-design','social-media-design','banner-design','roll-up-banner-design',
      'packaging-design','video-editing','reels-editing','tiktok-video-editing',
      'youtube-editing','motion-graphics','logo-animation','promotional-video-editing'
    ) THEN
    v_payment_preference := 'discuss';
  END IF;

  INSERT INTO public.client_projects (
    user_id, title, description, service_slug, contact_name, contact_email, payment_preference
  ) VALUES (
    v_user_id, v_title, v_description, v_enquiry.service_slug,
    v_enquiry.customer_name, v_enquiry.email, v_payment_preference
  ) RETURNING id INTO v_project_id;

  UPDATE public.service_enquiries
  SET converted_project_id = v_project_id, status = 'in progress'
  WHERE id = v_enquiry.id;

  RETURN jsonb_build_object(
    'project_id', v_project_id,
    'already_converted', false,
    'contact_email', v_enquiry.email,
    'contact_name', v_enquiry.customer_name,
    'title', v_title
  );
END;
$$;

REVOKE ALL ON FUNCTION public.convert_service_enquiry_to_project(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_service_enquiry_to_project(uuid) TO authenticated;
