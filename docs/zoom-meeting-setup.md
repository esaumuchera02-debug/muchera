# Zoom meetings for Muchera Connect

Muchera Connect creates scheduled Zoom meetings from the studio's Zoom account. The Zoom API is called only from a server function; Zoom credentials and host-start URLs are never sent to the browser.

## Zoom app setup

1. Sign in to the Zoom account that should host Muchera client meetings.
2. Open the [Zoom App Marketplace](https://marketplace.zoom.us/develop/create) and create a **Server-to-Server OAuth** app.
3. Activate the app and add the granular scope **Create a meeting**: `meeting:write:meeting:admin`.
4. Copy the app's Account ID, Client ID and Client Secret.
5. Identify the Zoom host user's email address or user ID. This account must be licensed/allowed to schedule meetings.
6. Store the four values as server-side runtime secrets. Never put them in Vite variables, browser code, GitHub commits, or a public `.env` file.

Required secret names:

- `ZOOM_ACCOUNT_ID`
- `ZOOM_CLIENT_ID`
- `ZOOM_CLIENT_SECRET`
- `ZOOM_HOST_USER_ID`

The server obtains a short-lived Server-to-Server OAuth token, creates a scheduled meeting for the configured host, enables the waiting room, disables join-before-host and automatic recording, and saves only the participant join URL on the matching project meeting. If saving the URL fails, it attempts to delete the newly created Zoom meeting to avoid leaving an orphaned call.

## Studio workflow

1. Open a client project and go to Muchera Connect → Meetings.
2. Confirm a pending request using **Create Zoom meeting & confirm**.
3. The client sees a **Join meeting** link on that project after the meeting is confirmed.

The existing manual HTTPS link option remains available for Google Meet or another provider. Zoom meetings are not embedded inside Muchera; the Join action opens Zoom. The workroom does not record calls.

## Verification

After adding the secrets to the deployment environment, test with a future meeting request on a non-production/test project first. Confirm that the studio can create the meeting and that the client account can see and open the participant join URL. Do not share the host's Zoom start URL.
