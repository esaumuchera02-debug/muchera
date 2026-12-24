-- Muchera Connect live chat: durable per-message read receipts.
-- Run this entire script once in the Supabase SQL Editor.
-- Presence and typing indicators use Supabase Realtime and need no database table.

BEGIN;

CREATE TABLE IF NOT EXISTS public.project_message_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.project_messages(id) ON DELETE CASCADE,
  reader_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_message_reads_once UNIQUE (message_id, reader_id)
);

CREATE INDEX IF NOT EXISTS project_message_reads_reader_idx
  ON public.project_message_reads(reader_id, read_at DESC);

ALTER TABLE public.project_message_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_message_reads FROM anon;
GRANT SELECT, INSERT ON public.project_message_reads TO authenticated;
GRANT ALL ON public.project_message_reads TO service_role;

DROP POLICY IF EXISTS "Project members read message receipts" ON public.project_message_reads;
CREATE POLICY "Project members read message receipts"
  ON public.project_message_reads FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.project_messages m
      JOIN public.client_projects p ON p.id = m.project_id
      WHERE m.id = message_id
        AND (
          p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
        )
    )
  );

DROP POLICY IF EXISTS "Recipients mark project messages read" ON public.project_message_reads;
CREATE POLICY "Recipients mark project messages read"
  ON public.project_message_reads FOR INSERT TO authenticated
  WITH CHECK (
    reader_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.project_messages m
      JOIN public.client_projects p ON p.id = m.project_id
      WHERE m.id = message_id
        AND m.sender_id <> (SELECT auth.uid())
        AND (
          p.user_id = (SELECT auth.uid())
          OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
        )
    )
  );

-- Add the receipt table to Supabase Realtime safely (no duplicate-publication error).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'project_message_reads'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.project_message_reads;
  END IF;
END $$;

COMMIT;
