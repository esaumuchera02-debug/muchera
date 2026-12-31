import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

type Props = { code: string; expiresInMinutes?: number };

function PrintDiscountVerificationEmail({ code, expiresInMinutes = 10 }: Props) {
  return <Html lang="en">
    <Head />
    <Preview>Use this 6-digit code to verify your email at checkout.</Preview>
    <Body style={{ backgroundColor: "#FFFFFF", color: "#171717", fontFamily: "Arial, Helvetica, sans-serif", padding: "24px 12px" }}>
      <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
        <Section style={{ padding: "8px 0 20px", borderBottom: "1px solid #E5E5E5" }}>
          <Text style={{ color: "#171717", fontSize: "14px", fontWeight: 700, letterSpacing: "1px", margin: 0 }}>MUCHERA ORIGIN</Text>
        </Section>
        <Section style={{ padding: "24px 0" }}>
          <Heading style={{ fontSize: "22px", lineHeight: "30px", margin: "0 0 12px", fontWeight: 600 }}>Your verification code</Heading>
          <Text style={{ color: "#404040", fontSize: "14px", lineHeight: "22px", margin: "0 0 20px" }}>
            Use the code below to verify your email address at checkout.
          </Text>
          <Section style={{ backgroundColor: "#F5F5F5", padding: "18px 20px", margin: "0 0 20px" }}>
            <Heading style={{ color: "#171717", fontSize: "32px", letterSpacing: "8px", lineHeight: "40px", margin: 0, textAlign: "center" }}>{code}</Heading>
          </Section>
          <Text style={{ color: "#525252", fontSize: "13px", lineHeight: "21px", margin: "0 0 12px" }}>
            This code expires in {expiresInMinutes} minutes. Do not share it with anyone.
          </Text>
          <Text style={{ color: "#525252", fontSize: "13px", lineHeight: "21px", margin: 0 }}>
            If you did not request this code, you can ignore this email.
          </Text>
        </Section>
        <Text style={{ borderTop: "1px solid #E5E5E5", color: "#737373", fontSize: "11px", lineHeight: "18px", paddingTop: "16px", margin: 0 }}>
          Muchera Origin · Nairobi, Kenya · muchera.co.ke
        </Text>
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: PrintDiscountVerificationEmail,
  subject: "Your Muchera Origin verification code",
  displayName: "Email verification code",
  previewData: { code: "482913", expiresInMinutes: 10 },
} satisfies TemplateEntry;
