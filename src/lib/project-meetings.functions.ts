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
      .rpc("studio_update_project_meeting", {
        p_meeting_id: meeting.id,
        p_status: "confirmed",
        p_meeting_url: zoomMeeting.join_url,
        p_meeting_provider: "zoom",
      });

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

    // The meeting is now confirmed in the database. Email failures must never
    // roll back that confirmation or prompt the admin to create a duplicate Zoom call.
    let notificationEmail: "sent" | "partial" | "failed" | "skipped" = "skipped";
    try {
      const { data: project, error: projectError } = await (context.supabase as any)
        .from("client_projects")
        .select("id,title,contact_name,contact_email")
        .eq("id", meeting.project_id)
        .maybeSingle();

      if (projectError || !project) {
        console.error("[Muchera Connect] Meeting confirmed, but project details for email could not be loaded:", {
          code: projectError?.code ?? "NO_PROJECT",
        });
        notificationEmail = "failed";
      } else {
        const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"]?.trim() || "mucheramodani@outlook.com";
        const clientEmail = typeof project.contact_email === "string" ? project.contact_email.trim() : "";
        const timezone = meeting.timezone || "Africa/Nairobi";
        const meetingDate = new Intl.DateTimeFormat("en-KE", {
          timeZone: timezone,
          dateStyle: "full",
          timeStyle: "short",
        }).format(startsAt) + " (" + timezone + ")";
        const { sendTemplateEmail } = await import("./email-templates/send-email");
        const recipients = [
          {
            to: adminEmail,
            role: "studio" as const,
            name: "Muchera studio",
            projectUrl: "https://muchera.co.ke/admin?tab=meetings",
            key: "studio",
          },
          ...(clientEmail ? [{
            to: clientEmail,
            role: "client" as const,
            name: project.contact_name || "there",
            projectUrl: "https://muchera.co.ke/projects/" + project.id,
            key: "client",
          }] : []),
        ];
        const results = await Promise.allSettled(recipients.map(recipient =>
          sendTemplateEmail("project-meeting-confirmed", recipient.to, {
            idempotencyKey: "project-meeting-confirmed:" + meeting.id + ":" + recipient.key,
            templateData: {
              name: recipient.name,
              title: meeting.title || project.title,
              reference: project.id.slice(0, 8),
              meetingDate,
              duration,
              timezone,
              joinUrl: zoomMeeting.join_url,
              projectUrl: recipient.projectUrl,
              recipientRole: recipient.role,
            },
          }),
        ));
        const delivered = results.filter(result => result.status === "fulfilled" && result.value.sent).length;
        const failed = results.length - delivered;
        notificationEmail = failed === 0 ? "sent" : delivered > 0 ? "partial" : "failed";
        results.forEach((result, index) => {
          if (result.status === "rejected") {
            console.error("[Muchera Connect] Meeting confirmed, but notification email failed:", {
              recipient: recipients[index]?.key,
              errorType: result.reason instanceof Error ? result.reason.name : "unknown",
            });
          } else if (!result.value.sent) {
            console.warn("[Muchera Connect] Meeting email recipient was suppressed:", recipients[index]?.key);
          }
        });
        if (!clientEmail) {
          console.warn("[Muchera Connect] Meeting confirmed, but the project has no client contact email.");
          notificationEmail = delivered > 0 ? "partial" : "failed";
        }
      }
    } catch (error) {
      console.error("[Muchera Connect] Meeting confirmed, but email notification processing failed:", {
        errorType: error instanceof Error ? error.name : "unknown",
      });
      notificationEmail = "failed";
    }

    return { confirmed: true, joinUrl: zoomMeeting.join_url, notificationEmail };
  });
