CREATE TABLE public.service_enquiries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 service_slug text NOT NULL,
 department text NOT NULL,
 service_name text NOT NULL,
 customer_name text NOT NULL,
 email text NOT NULL,
 phone text NOT NULL,
 details jsonb NOT NULL,
 attachments jsonb NOT NULL DEFAULT '[]'::jsonb
);
GRANT ALL ON public.service_enquiries TO service_role;
ALTER TABLE public.service_enquiries ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.service_enquiries IS 'Private quote requests. Public submission is validated by server functions; no visitor read access.';