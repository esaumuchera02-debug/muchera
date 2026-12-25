# Muchera Connect meeting rescheduling

Apply `supabase/migrations/20261225140000_project_meeting_reschedule.sql` after the existing meeting and activity-notification migrations.

## Behavior

- A client can reschedule their own requested or confirmed meeting.
- Rescheduling creates a new requested meeting and cancels the previous meeting in one database transaction.
- If validation or insertion fails, the original meeting remains unchanged.
- Existing meeting activity triggers record both the new request and the cancellation.
- Clients still cannot edit meeting URLs, provider settings, studio notes or confirmation status.

## Verification

- Reschedule a requested meeting as the client and confirm the old request becomes cancelled and the replacement becomes requested.
- Reschedule a confirmed meeting as the client and confirm the old confirmed slot is cancelled.
- Attempt to reschedule another client's meeting; the RPC must reject it.
- Attempt to use a past time or duration over three hours; the RPC must reject it without changing the original.
- Confirm the activity and notification trigger records both sides of the change.
