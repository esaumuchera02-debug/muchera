# Muchera Connect project milestones

Apply `supabase/migrations/20261225160000_project_milestones.sql` after the workroom, notification and project-event migrations.

## Behavior

- Studio admins can create, reorder, edit and update milestone status.
- Clients can read milestones only for their own projects.
- Milestone creation and changes are appended to the project conversation as activity events.
- Clients receive in-app notifications when a milestone is added, updated or completed.
- Milestones support a title, description, optional due date and planned / in-progress / completed status.

## Verification

- Create and update a milestone as studio admin.
- Confirm the client can read it and receives the activity notification.
- Confirm a client cannot insert, update or delete milestones.
- Confirm a client cannot read another project's milestones.
- Confirm completing a milestone creates a single completion event and notification.
