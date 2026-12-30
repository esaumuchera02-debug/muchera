-- Add persistent per-user pinning for Muchera Connect conversations.
-- Existing Star, Archive and Mute preferences remain unchanged.
begin;

alter table public.project_inbox_preferences
  add column if not exists is_pinned boolean not null default false;

commit;
