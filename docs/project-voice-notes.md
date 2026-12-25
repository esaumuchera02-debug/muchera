# Muchera Connect voice notes

Apply `supabase/migrations/20261225150000_project_voice_notes.sql` after the project workroom storage and file-table migrations.

## Behavior

- Signed-in project members can record a short audio note from the conversation composer.
- Voice notes use the existing private `project-workroom-files` bucket and `project_files` access policies.
- Voice notes are posted as file messages, can be played in the conversation through short-lived signed URLs, and remain downloadable.
- The same 20 MB file-size limit applies. Audio MIME types are explicitly allow-listed.

## Verification

- Record and send a voice note from a client account; confirm the studio can play it.
- Record and send one from the studio account; confirm the client can play it.
- Confirm audio files are stored in the private bucket and cannot be read without project membership.
- Confirm unsupported browsers receive a clear error and can continue using text and file attachments.
- Confirm a recording larger than 20 MB is rejected.
