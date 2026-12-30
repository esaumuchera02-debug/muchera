import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  name?: string;
  title?: string;
  reference?: string;
  updatedAt?: string;
  projectUrl?: string;
  senderName?: string;
  unsubscribeUrl?: string;
}

const colors = { paper: "#ffffff", ink: "#111111", muted: "#737373", teal: "#0f766e", soft: "#f0fdfa", line: "#d1fae5" };

function ProjectMessageEmail({ name, title, reference, updatedAt, projectUrl, senderName, unsubscribeUrl }: Props) {
  return <Html lang="en" dir="ltr">
    <Head />
    <Preview>{senderName || "A project participant"} sent a new message about {title || "your project"}.</Preview>
    <Body style={{ backgroundColor: "#f5f7f7", color: colors.ink, fontFamily: "Arial, sans-serif", padding: "24px 0" }}>
      <Container style={{ maxWidth: "560px", margin: "0 auto", padding: "32px 24px", backgroundColor: colors.paper, border: "1px solid #e5e7eb", borderRadius: "18px" }}>
        <Section style={{ borderBottom: "1px solid #e5e7eb", paddingBottom: "20px", marginBottom: "28px" }}>
          <Text style={{ margin: 0, fontSize: "12px", fontWeight: 800, letterSpacing: "2px" }}>MUCHERA ORIGIN</Text>
          <Text style={{ margin: "7px 0 0", color: colors.teal, fontSize: "11px", fontWeight: 700, letterSpacing: "1.6px" }}>CONNECT · PRIVATE PROJECT WORKROOM</Text>
        </Section>
        <Text style={{ color: colors.teal, fontSize: "12px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase" }}>New message</Text>
        <Heading style={{ margin: "8px 0 12px", fontSize: "28px", lineHeight: "36px" }}>A new message is waiting.</Heading>
        <Text style={{ color: colors.muted, lineHeight: "24px" }}>Hi {name || "there"}, <strong>{senderName || "A project participant"}</strong> sent a message in your Muchera Connect workroom.</Text>
        <Section style={{ margin: "24px 0", padding: "18px", backgroundColor: colors.soft, border: "1px solid " + colors.line, borderLeft: "4px solid " + colors.teal, borderRadius: "12px" }}>
          <Text style={{ margin: 0, color: colors.teal, fontSize: "13px", fontWeight: 700 }}>{title || "Your project"}</Text>
          <Text style={{ margin: "8px 0 0", fontSize: "14px", lineHeight: "22px" }}>Sign in to Muchera Connect to read your new message securely.</Text>
        </Section>
        <Text style={{ color: colors.muted, fontSize: "12px" }}>Project ref: {reference || "—"}{updatedAt ? " · " + updatedAt : ""}</Text>
        <Button href={projectUrl || "https://muchera.co.ke/projects"} style={{ display: "block", marginTop: "24px", backgroundColor: colors.ink, color: colors.paper, textAlign: "center", borderRadius: "10px", padding: "15px 22px", fontSize: "14px", fontWeight: 700 }}>Open Muchera Connect</Button>
        <Text style={{ marginTop: "26px", color: colors.muted, fontSize: "12px", lineHeight: "20px" }}>For your privacy, message contents are never included in email notifications. Sign in to your private project portal to read the conversation.</Text>
        {unsubscribeUrl ? <Text style={{ marginTop: "18px", color: colors.muted, fontSize: "11px", lineHeight: "18px" }}>Prefer not to receive project message emails? <a href={unsubscribeUrl} style={{ color: colors.ink, textDecoration: "underline" }}>Manage email notifications</a>. This will not turn off in-app or browser alerts.</Text> : null}
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: ProjectMessageEmail,
  subject: (data: Record<string, any>) => "New message: " + (data["title"] || "Muchera Connect") + " | MUCHERA ORIGIN",
  displayName: "Muchera Connect message",
  previewData: { name: "Alex", title: "Brand identity", reference: "141d14ee", senderName: "Muchera studio", updatedAt: "25 Dec 2026, 8:30 PM EAT", projectUrl: "https://muchera.co.ke/projects/141d14ee" },
} satisfies TemplateEntry;
