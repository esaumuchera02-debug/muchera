# Muchera Connect meeting security

Apply `supabase/migrations/20261225210000_harden_project_meeting_permissions.sql` after the existing project meeting and reschedule migrations.

## Permission model

- Authenticated project members retain SELECT access through the existing project-owner/admin RLS policy.
- Authenticated users may INSERT only request fields. Database defaults and the validation trigger own IDs and timestamps. The RLS INSERT policy requires the authenticated creator, a future requested meeting, and a null meeting URL.
- Clients cancel only their own meetings through `client_cancel_project_meeting(uuid)`.
- Studio staff confirm, decline, or complete meetings through `studio_update_project_meeting(uuid,text,text,text,text)`, which checks the admin role and valid status transitions.
- Direct UPDATE is revoked from authenticated users. The SECURITY DEFINER RPCs are the only browser-facing update path.
- `meeting_provider` on a client INSERT is a preference for the studio, not a confirmed provider. It is constrained to the existing allowed provider values. The confirmed provider and URL are written only by the studio RPC.
- Meeting IDs and creation timestamps cannot be changed after INSERT. Client INSERTs cannot supply those fields.

## Application changes

The project workroom now uses the client cancellation or studio update RPC. Zoom creation also saves the returned Zoom URL through the studio RPC; if saving fails, the server attempts to delete the unlinked Zoom meeting.

## SQL verification after applying the migration

1. Confirm authenticated has no table-level UPDATE grant on `project_meetings`.
2. Confirm no authenticated column-level UPDATE grants remain on `project_meetings`.
3. Confirm authenticated has INSERT only on the request columns.
4. Confirm authenticated can execute both meeting RPCs, while anon and PUBLIC cannot.
5. Confirm the existing SELECT and INSERT RLS policies remain enabled and unchanged.
6. Confirm the validation trigger is enabled.

## Required production smoke tests

Use two separate confirmed customer accounts (A and B), plus the studio admin account.

- Customer A requests a future meeting; it is visible to A and the studio.
- Customer A cannot read Customer B's meeting.
- Customer A cannot cancel Customer B's meeting through the cancellation RPC.
- Customer A can cancel their own requested or confirmed meeting.
- Customer A cannot call the studio RPC successfully.
- Customer A cannot UPDATE a meeting directly through PostgREST.
- Customer A cannot insert a meeting with a supplied ID, creation timestamp, status, meeting URL, or studio note.
- Studio can confirm a requested meeting with a valid HTTPS provider URL.
- Studio cannot confirm without both a valid URL and provider.
- Studio cannot use a Google Meet, Teams, or Zoom provider with a mismatched host.
- Studio can decline a requested meeting and complete a confirmed meeting.
- Terminal meetings cannot be changed to another status.
- Client rescheduling creates a new requested meeting and cancels the prior meeting atomically.
- Activity messages and notifications are generated once for each successful state transition.
- Zoom creation stores the meeting through the studio RPC and cleans up an unlinked Zoom meeting if the database update fails.

Do not mark production meeting security complete until the migration has been applied and these checks have been performed against real authenticated sessions.
