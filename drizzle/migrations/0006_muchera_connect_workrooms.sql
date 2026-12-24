-- Muchera Connect: secure project workrooms, messages, shared files and meeting requests.
-- Additive migration. Existing client_projects/project_updates and payment records remain unchanged.

BEGIN;

CREATE TABLE IF NOT EXISTS public.project_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_messages_body_length CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000)
);

CREATE INDEX IF NOT EXISTS project_messages_project_created_idx
  ON public.project_messages(project_id, created_at ASC);

ALTER TABLE public.project_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_messages FROM anon;
GRANT SELECT, INSERT ON public.project_messages TO authenticated;
GRANT ALL ON public.project_messages TO service_role;

DROP POLICY IF EXISTS "Project members read messages" ON public.project_messages;
CREATE POLICY "Project members read messages"
  ON public.project_messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id = project_id
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
  );

DROP POLICY IF EXISTS "Project members send messages" ON public.project_messages;
CREATE POLICY "Project members send messages"
  ON public.project_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id = project_id
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
  );

-- Messages are append-only: no authenticated UPDATE or DELETE grants/policies.

CREATE TABLE IF NOT EXISTS public.project_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  title text NOT NULL,
  agenda text NOT NULL DEFAULT '',
  meeting_type text NOT NULL DEFAULT 'project_review'
    CHECK (meeting_type IN ('consultation', 'project_review', 'handover')),
  meeting_channel text NOT NULL DEFAULT 'video'
    CHECK (meeting_channel IN ('video', 'phone', 'in_person')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  timezone text NOT NULL DEFAULT 'Africa/Nairobi',
  status text NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'confirmed', 'cancelled', 'completed')),
  meeting_url text,
  studio_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_meetings_title_length CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
  CONSTRAINT project_meetings_agenda_length CHECK (char_length(agenda) <= 3000),
  CONSTRAINT project_meetings_studio_note_length CHECK (char_length(studio_note) <= 2000),
  CONSTRAINT project_meetings_duration CHECK (
    ends_at > starts_at
    AND ends_at <= starts_at + interval '3 hours'
  ),
  CONSTRAINT project_meetings_timezone_length CHECK (char_length(timezone) BETWEEN 1 AND 80),
  CONSTRAINT project_meetings_url_length CHECK (meeting_url IS NULL OR char_length(meeting_url) <= 2048)
);

CREATE INDEX IF NOT EXISTS project_meetings_project_start_idx
  ON public.project_meetings(project_id, starts_at ASC);

ALTER TABLE public.project_meetings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_meetings FROM anon;
GRANT SELECT, INSERT ON public.project_meetings TO authenticated;
GRANT UPDATE (status) ON public.project_meetings TO authenticated;
GRANT UPDATE (title, agenda, meeting_type, meeting_channel, starts_at, ends_at, timezone, status, meeting_url, studio_note, updated_at)
  ON public.project_meetings TO authenticated;
GRANT ALL ON public.project_meetings TO service_role;

DROP POLICY IF EXISTS "Project members read meetings" ON public.project_meetings;
CREATE POLICY "Project members read meetings"
  ON public.project_meetings FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id = project_id
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
  );

DROP POLICY IF EXISTS "Project members request meetings" ON public.project_meetings;
CREATE POLICY "Project members request meetings"
  ON public.project_meetings FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND status = 'requested'
    AND meeting_url IS NULL
    AND EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id = project_id
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
    AND starts_at > now()
  );

DROP POLICY IF EXISTS "Studio manages meeting arrangements" ON public.project_meetings;
CREATE POLICY "Studio manages meeting arrangements"
  ON public.project_meetings FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Clients cancel their pending meeting requests" ON public.project_meetings;
CREATE POLICY "Clients cancel their pending meeting requests"
  ON public.project_meetings FOR UPDATE TO authenticated
  USING (created_by = (SELECT auth.uid()) AND status = 'requested')
  WITH CHECK (created_by = (SELECT auth.uid()) AND status = 'cancelled');

CREATE OR REPLACE FUNCTION public.validate_project_meeting()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF char_length(btrim(NEW.title)) NOT BETWEEN 3 AND 140
     OR char_length(NEW.agenda) > 3000
     OR char_length(NEW.studio_note) > 2000
     OR NEW.ends_at <= NEW.starts_at
     OR NEW.ends_at > NEW.starts_at + interval '3 hours'
     OR char_length(NEW.timezone) NOT BETWEEN 1 AND 80
     OR (NEW.meeting_url IS NOT NULL AND char_length(NEW.meeting_url) > 2048) THEN
    RAISE EXCEPTION 'Invalid meeting details';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.starts_at <= now() OR NEW.status <> 'requested' OR NEW.meeting_url IS NOT NULL THEN
      RAISE EXCEPTION 'New meetings must be future requests awaiting studio confirmation';
    END IF;
  ELSIF NOT (SELECT public.has_role((SELECT auth.uid()), 'admin')) THEN
    IF NEW.status <> 'cancelled' OR OLD.status <> 'requested'
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.agenda IS DISTINCT FROM OLD.agenda
       OR NEW.meeting_type IS DISTINCT FROM OLD.meeting_type
       OR NEW.meeting_channel IS DISTINCT FROM OLD.meeting_channel
       OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
       OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
       OR NEW.timezone IS DISTINCT FROM OLD.timezone
       OR NEW.meeting_url IS DISTINCT FROM OLD.meeting_url
       OR NEW.studio_note IS DISTINCT FROM OLD.studio_note
       OR NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.project_id IS DISTINCT FROM OLD.project_id THEN
      RAISE EXCEPTION 'Clients may only cancel their own pending meeting requests';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.validate_project_meeting() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS validate_project_meeting ON public.project_meetings;
CREATE TRIGGER validate_project_meeting
  BEFORE INSERT OR UPDATE ON public.project_meetings
  FOR EACH ROW EXECUTE FUNCTION public.validate_project_meeting();

CREATE TABLE IF NOT EXISTS public.project_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_files_name_length CHECK (char_length(btrim(file_name)) BETWEEN 1 AND 180),
  CONSTRAINT project_files_path CHECK (storage_path LIKE project_id::text || '/%'),
  CONSTRAINT project_files_mime CHECK (mime_type IN (
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
    'application/zip', 'video/mp4',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )),
  CONSTRAINT project_files_size CHECK (size_bytes BETWEEN 1 AND 20971520)
);

CREATE INDEX IF NOT EXISTS project_files_project_created_idx
  ON public.project_files(project_id, created_at DESC);

ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_files FROM anon;
GRANT SELECT, INSERT, DELETE ON public.project_files TO authenticated;
GRANT ALL ON public.project_files TO service_role;

DROP POLICY IF EXISTS "Project members read shared files" ON public.project_files;
CREATE POLICY "Project members read shared files"
  ON public.project_files FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id = project_id
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
  );

DROP POLICY IF EXISTS "Project members upload shared files" ON public.project_files;
CREATE POLICY "Project members upload shared files"
  ON public.project_files FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id = project_id
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
  );

DROP POLICY IF EXISTS "Uploader or studio removes shared file records" ON public.project_files;
CREATE POLICY "Uploader or studio removes shared file records"
  ON public.project_files FOR DELETE TO authenticated
  USING (
    uploaded_by = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );

-- Private bucket for workroom collaboration files; existing delivery bucket is untouched.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-workroom-files',
  'project-workroom-files',
  false,
  20971520,
  ARRAY[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
    'application/zip', 'video/mp4',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Project members read workroom storage" ON storage.objects;
CREATE POLICY "Project members read workroom storage"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'project-workroom-files'
    AND EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id::text = split_part(name, '/', 1)
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
  );

DROP POLICY IF EXISTS "Project members upload workroom storage" ON storage.objects;
CREATE POLICY "Project members upload workroom storage"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-workroom-files'
    AND EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id::text = split_part(name, '/', 1)
        AND (p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
    )
    AND split_part(name, '/', 2) <> ''
    AND split_part(name, '/', 3) = ''
  );

DROP POLICY IF EXISTS "Uploader or studio delete workroom storage" ON storage.objects;
CREATE POLICY "Uploader or studio delete workroom storage"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-workroom-files'
    AND (
      (SELECT public.has_role((SELECT auth.uid()), 'admin'))
      OR EXISTS (
        SELECT 1 FROM public.project_files f
        WHERE f.storage_path = name AND f.uploaded_by = (SELECT auth.uid())
      )
    )
  );

COMMIT;
