import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  name?: string;
  title?: string;
  reference?: string;
  meetingDate?: string;
  duration?: number;
  timezone?: string;
  joinUrl?: string;
  projectUrl?: string;
  recipientRole?: "client" | "studio";
}

const colors = { ink: "#111111", muted: "#737373", teal: "#0f766e", soft: "#f0fdfa", line: "#d1fae5" };

function ProjectMeetingConfirmedEmail({
  name, title, reference, meetingDate, duration, timezone, joinUrl, projectUrl, recipientRole,
}: Props) {
  const isStudio = recipientRole === "studio";
  return <Html lang="en" dir="ltr">
    <Head />
    <Preview>{`Meeting confirmed: ${title || "Your Muchera Connect project"}`}</Preview>
    <Body style={{ backgroundColor: "#f5f7f7", color: colors.ink, fontFamily: "Arial, sans-serif", padding: "24px 0" }}>
      <Container style={{ maxWidth: "560px", margin: "0 auto", padding: "32px 24px", backgroundColor: "#ffffff", border: "1px solid #e5e7eb", borderRadius: "18px" }}>
        <Section style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: "20px", marginBottom: "28px" }}>
          <Text style={{ margin: 0, fontSize: "12px", fontWeight: 800, letterSpacing: "2px" }}>MUCHERA ORIGIN</Text>
          <Text style={{ margin: "7px 0 0", color: colors.teal, fontSize: "11px", fontWeight: 700, letterSpacing: "1.6px" }}>CONNECT · PRIVATE PROJECT WORKROOM</Text>
        </Section>
        <Text style={{ color: colors.teal, fontSize: "12px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>Meeting confirmed</Text>
        <Heading style={{ margin: "8px 0 12px", fontSize: "28px", lineHeight: "36px" }}>Your meeting is booked.</Heading>
        <Text style={{ color: colors.muted, lineHeight: "24px" }}>Hi {name || (isStudio ? "Muchera studio" : "there")}, {isStudio ? "a project meeting has been confirmed." : "the studio has confirmed your project meeting."}</Text>
        <Section style={{ margin: "24px 0", padding: "18px", backgroundColor: colors.soft, border: "1px solid " + colors.line, borderLeft: "4px solid " + colors.teal, borderRadius: "12px" }}>
          <Text style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}>{title || "Project meeting"}</Text>
          <Text style={{ margin: "12px 0 0", fontSize: "14px", lineHeight: "22px" }}>Date &amp; time: <strong>{meetingDate || "See project details"}</strong></Text>
          <Text style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "22px" }}>Duration: <strong>{duration ? `${duration} minutes` : "See project details"}</strong></Text>
          <Text style={{ margin: "6px 0 0", fontSize: "14px", lineHeight: "22px" }}>Platform: <strong>Zoom</strong>{timezone ? ` · ${timezone}` : ""}</Text>
        </Section>
        <Text style={{ color: colors.muted, fontSize: "12px" }}>Project ref: {reference || "—"}</Text>
        {joinUrl && <Button href={joinUrl} style={{ display: "block", marginTop: "20px", backgroundColor: colors.ink, color: "#ffffff", textAlign: "center", borderRadius: "10px", padding: "15px 22px", fontSize: "14px", fontWeight: 700 }}>Join Zoom meeting</Button>}
        <Button href={projectUrl || "https://muchera.co.ke/projects"} style={{ display: "block", marginTop: "12px", backgroundColor: "#ffffff", color: colors.ink, textAlign: "center", border: "1px solid #d4d4d4", borderRadius: "10px", padding: "14px 22px", fontSize: "14px", fontWeight: 700 }}>Open Muchera Connect</Button>
        <Text style={{ marginTop: "26px", color: colors.muted, fontSize: "12px", lineHeight: "20px" }}>Keep this email for your meeting details. If the time needs to change, contact the other project participant through Muchera Connect.</Text>
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: ProjectMeetingConfirmedEmail,
  subject: (data: Record<string, any>) => "Meeting confirmed: " + (data["title"] || "Muchera Connect") + " | MUCHERA ORIGIN",
  displayName: "Muchera Connect meeting confirmed",
  previewData: {
    name: "Alex", title: "Brand identity review", reference: "141d14ee",
    meetingDate: "5 Jan 2027, 11:00 AM EAT", duration: 45, timezone: "Africa/Nairobi",
    joinUrl: "https://zoom.us/j/example", projectUrl: "https://muchera.co.ke/projects/141d14ee",
  },
} satisfies TemplateEntry;
