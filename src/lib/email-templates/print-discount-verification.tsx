import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

type Props = { code: string; expiresInMinutes?: number };

function PrintDiscountVerificationEmail({ code, expiresInMinutes = 10 }: Props) {
  return <Html lang="en">
    <Head />
    <Preview>Your Muchera Origin 5% first print order discount code</Preview>
    <Body style={{ backgroundColor: "#F3F4F6", color: "#171717", fontFamily: "Arial, Helvetica, sans-serif", padding: "28px 12px" }}>
      <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: "#FFFFFF", border: "1px solid #E7E7EB", borderRadius: "16px", overflow: "hidden" }}>
        <Section style={{ backgroundColor: "#111111", padding: "24px 28px" }}>
          <Text style={{ color: "#FFFFFF", fontSize: "17px", fontWeight: 700, letterSpacing: "2px", margin: 0 }}>MUCHERA ORIGIN</Text>
          <Text style={{ color: "#D1D5DB", fontSize: "10px", letterSpacing: "1.5px", margin: "7px 0 0" }}>PRINT STUDIO</Text>
        </Section>
        <Section style={{ padding: "30px 28px" }}>
          <Text style={{ color: "#6D5CE8", fontSize: "10px", fontWeight: 700, letterSpacing: "1.5px" }}>WELCOME OFFER</Text>
          <Heading style={{ fontSize: "26px", margin: "8px 0 12px" }}>Verify your email</Heading>
          <Text style={{ color: "#667085", fontSize: "14px", lineHeight: "22px" }}>Enter this one-time code at checkout to claim 5% off your first eligible Muchera Origin printing order.</Text>
          <Section style={{ backgroundColor: "#F7F7F9", border: "1px solid #E7E7EB", borderRadius: "12px", padding: "18px", margin: "22px 0", textAlign: "center" }}>
            <Heading style={{ fontSize: "32px", letterSpacing: "8px", margin: 0 }}>{code}</Heading>
          </Section>
          <Text style={{ color: "#667085", fontSize: "12px", lineHeight: "20px" }}>This code expires in {expiresInMinutes} minutes. If you did not request it, you can ignore this email. Do not share this code with anyone.</Text>
          <Text style={{ color: "#667085", fontSize: "11px", marginTop: "24px" }}>Muchera Origin · Nairobi, Kenya · muchera.co.ke</Text>
        </Section>
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: PrintDiscountVerificationEmail,
  subject: "Your Muchera Origin 5% printing welcome offer code",
  displayName: "Print first-order discount verification",
  previewData: { code: "482913", expiresInMinutes: 10 },
} satisfies TemplateEntry;
