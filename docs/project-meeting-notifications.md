# Muchera Connect meeting activity and notifications

Apply `supabase/migrations/20261225130000_project_meeting_activity_notifications.sql` after the existing Muchera Connect workroom and notification migrations.

## Behavior

- A client meeting request creates an activity card in the project's conversation and notifies studio admins.
- A meeting proposed by the studio notifies the client.
- Studio confirmation creates a conversation event and notifies the client.
- Studio decline notifies the client; client cancellation notifies studio admins.
- Meeting completion can notify the client.
- Notification recipients are resolved by the database from the project owner and admin-role records. The browser cannot choose another recipient.

## Verification

- Request a meeting as a client and confirm that the admin receives an in-app notification and both parties see the activity event.
- Confirm a requested meeting as studio admin and confirm the client notification and conversation event.
- Cancel as client and as admin; verify that the opposite party receives the appropriate notification.
- Confirm project A's client cannot receive meeting events or notifications for project B.
- Confirm meeting link/provider details appear only in project-member conversations and existing project access policies remain in force.
