import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({ meetingId: z.string().uuid() });

type ZoomTokenResponse = { access_token?: string; error?: string };
type ZoomMeetingResponse = { id?: number; join_url?: string; start_url?: string; message?: string; code?: number };

export const createZoomProjectMeeting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) {
      throw new Error("Only the Muchera studio can create Zoom meetings.");
    }

    const { data: meeting, error: meetingError } = await (context.supabase as any)
      .from("project_meetings")
      .select("id,project_id,title,agenda,starts_at,ends_at,timezone,status,meeting_url")
      .eq("id", data.meetingId)
      .maybeSingle();

    if (meetingError || !meeting) throw new Error("The meeting request could not be found.");
    if (meeting.status !== "requested" || meeting.meeting_url) {
      throw new Error("This meeting has already been handled. Refresh the project and try again.");
    }

    const startsAt = new Date(meeting.starts_at);
    const endsAt = new Date(meeting.ends_at);
    const duration = Math.ceil((endsAt.getTime() - startsAt.getTime()) / 60_000);
    if (!Number.isFinite(duration) || duration < 1 || duration > 180 || startsAt <= new Date() || (typeof meeting.agenda === "string" && meeting.agenda.length > 2000)) {
      throw new Error("This meeting request has an invalid or expired time.");
    }

    const accountId = process.env["ZOOM_ACCOUNT_ID"];
    const clientId = process.env["ZOOM_CLIENT_ID"];
    const clientSecret = process.env["ZOOM_CLIENT_SECRET"];
    const hostUserId = process.env["ZOOM_HOST_USER_ID"];
    if (!accountId || !clientId || !clientSecret || !hostUserId) {
      throw new Error("Zoom is not configured yet. Add the four Zoom server secrets before creating meetings.");
    }

    const basicAuth = btoa(`${clientId}:${clientSecret}`);
    const tokenResponse = await fetch(
      `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`,
      {
        method: "POST",
        headers: { Authorization: `Basic ${basicAuth}`, "Content-Type": "application/x-www-form-urlencoded" },
      },
    );
    const tokenBody = (await tokenResponse.json().catch(() => ({}))) as ZoomTokenResponse;
    if (!tokenResponse.ok || !tokenBody.access_token) {
      console.error("[Muchera Connect] Zoom token request failed:", tokenResponse.status, tokenBody.error ?? "unknown");
      throw new Error("Zoom could not authorize Muchera. Check the Zoom app credentials and meeting scope.");
    }

    const zoomResponse = await fetch(
      `https://api.zoom.us/v2/users/${encodeURIComponent(hostUserId)}/meetings`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenBody.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topic: meeting.title,
          type: 2,
          start_time: startsAt.toISOString(),
          duration,
          timezone: meeting.timezone || "Africa/Nairobi",
          agenda: meeting.agenda || undefined,
          settings: {
            waiting_room: true,
            join_before_host: false,
            host_video: true,
            participant_video: true,
            auto_recording: "none",
          },
        }),
      },
    );
    const zoomMeeting = (await zoomResponse.json().catch(() => ({}))) as ZoomMeetingResponse;
    if (!zoomResponse.ok || !zoomMeeting.join_url) {
      console.error("[Muchera Connect] Zoom meeting creation failed:", zoomResponse.status, zoomMeeting.code ?? "unknown");
      throw new Error("Zoom could not create this meeting. Check the host account, app permissions and Zoom plan.");
    }

    const { data: updatedMeeting, error: updateError } = await (context.supabase as any)
      .from("project_meetings")
      .update({ status: "confirmed", meeting_url: zoomMeeting.join_url, meeting_provider: "zoom" })
      .eq("id", meeting.id)
      .eq("status", "requested")
      .select("id")
      .maybeSingle();

    if (updateError || !updatedMeeting) {
      // Avoid leaving an unlinked Zoom meeting behind if the project record could not be confirmed.
      if (zoomMeeting.id) {
        const deleteResponse = await fetch(
          `https://api.zoom.us/v2/meetings/${zoomMeeting.id}`,
          { method: "DELETE", headers: { Authorization: `Bearer ${tokenBody.access_token}` } },
        );
        if (!deleteResponse.ok) console.error("[Muchera Connect] Could not clean up unlinked Zoom meeting:", zoomMeeting.id);
      }
      throw new Error("Zoom created the call, but Muchera could not save it to the project. Refresh before retrying.");
    }

    return { confirmed: true, joinUrl: zoomMeeting.join_url };
  });
