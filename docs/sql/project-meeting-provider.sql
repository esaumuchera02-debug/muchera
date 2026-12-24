-- Run once in the Supabase SQL Editor after the Muchera Connect workroom tables exist.
-- Adds a durable provider label to each project meeting without changing existing meeting URLs.

ALTER TABLE public.project_meetings
  ADD COLUMN IF NOT EXISTS meeting_provider text;

UPDATE public.project_meetings
SET meeting_provider = CASE
  WHEN meeting_url IS NULL THEN NULL
  WHEN lower(meeting_url) LIKE '%zoom.us/%' OR lower(meeting_url) LIKE '%zoom.com/%' THEN 'zoom'
  WHEN lower(meeting_url) LIKE '%meet.google.com/%' THEN 'google_meet'
  WHEN lower(meeting_url) LIKE '%teams.microsoft.com/%' OR lower(meeting_url) LIKE '%teams.live.com/%' THEN 'microsoft_teams'
  ELSE 'custom'
END
WHERE meeting_provider IS NULL AND meeting_url IS NOT NULL;

ALTER TABLE public.project_meetings
  ADD CONSTRAINT project_meetings_provider_check
  CHECK (meeting_provider IS NULL OR meeting_provider IN ('zoom', 'google_meet', 'microsoft_teams', 'custom'));
