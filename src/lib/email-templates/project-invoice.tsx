import { Body, Container, Head, Heading, Hr, Html, Img, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  name?: string;
  invoiceNumber?: string;
  issueDate?: string;
  projectTitle?: string;
  projectReference?: string;
  scope?: string;
  deliveryDate?: string;
  total?: string;
  deposit?: string;
  balance?: string;
  paymentTerms?: string;
}

const ink = "#111111";
const muted = "#667085";
const line = "#E7E7EB";
const accent = "#6D5CE8";
const logoUrl = "https://muchera.co.ke/muchera-logo-email.png";

function ProjectInvoiceEmail({ name, invoiceNumber, issueDate, projectTitle, projectReference, scope, deliveryDate, total, deposit, balance, paymentTerms }: Props) {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>Invoice {invoiceNumber || ""} from Muchera Origin · {total || ""}</Preview>
      <Body style={{ backgroundColor: "#F3F4F6", color: ink, fontFamily: "Arial, Helvetica, sans-serif", padding: "28px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto", backgroundColor: "#FFFFFF", border: "1px solid " + line, borderRadius: "16px", overflow: "hidden" }}>
          <Section style={{ backgroundColor: "#111111", padding: "26px 30px 24px" }}>
            <Section style={{ display: "inline-block", backgroundColor: "#111111", borderRadius: "10px", padding: "10px 14px" }}>
              <Img src={logoUrl} alt="Muchera Origin" width="168" style={{ display: "block", width: "168px", height: "auto", maxHeight: "68px", objectFit: "contain" }} />
            </Section>
            <Text style={{ color: "#D1D5DB", fontSize: "10px", fontWeight: 700, letterSpacing: "2px", margin: "13px 0 0" }}>DIGITAL CREATIVE SERVICES  ·  NAIROBI</Text>
          </Section>

          <Section style={{ padding: "32px 30px 28px" }}>
            <Text style={{ color: accent, fontSize: "10px", fontWeight: 700, letterSpacing: "1.8px", margin: "0 0 9px" }}>MUCHERA ORIGIN  /  PROJECT BILLING</Text>
            <Heading style={{ color: ink, fontSize: "29px", lineHeight: "36px", margin: "0 0 7px" }}>INVOICE</Heading>
            <Text style={{ color: muted, fontSize: "13px", lineHeight: "21px", margin: 0 }}>Invoice no. <strong style={{ color: ink }}>{invoiceNumber || "—"}</strong> · Issued {issueDate || "—"}</Text>

            <Hr style={{ borderColor: line, margin: "23px 0" }} />
            <Section style={{ marginBottom: "20px" }}>
              <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 6px" }}>BILLED TO</Text>
              <Text style={{ color: ink, fontSize: "15px", fontWeight: 700, margin: 0 }}>{name || "Client"}</Text>
            </Section>
            <Section style={{ border: "1px solid " + line, borderRadius: "12px", padding: "17px 19px", marginBottom: "20px" }}>
              <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 6px" }}>PROJECT</Text>
              <Text style={{ color: ink, fontSize: "15px", fontWeight: 700, margin: 0 }}>{projectTitle || "Studio project"}</Text>
              <Text style={{ color: muted, fontSize: "12px", margin: "5px 0 0" }}>Reference: {projectReference || "—"}</Text>
            </Section>

            <Section style={{ backgroundColor: "#F7F7F9", borderRadius: "12px", padding: "19px 20px", margin: "0 0 20px" }}>
              <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 8px" }}>DESCRIPTION OF WORK</Text>
              <Text style={{ color: "#333333", fontSize: "13px", lineHeight: "22px", whiteSpace: "pre-wrap", margin: 0 }}>{scope || "As agreed with the studio."}</Text>
              {deliveryDate && <Text style={{ color: muted, fontSize: "12px", margin: "13px 0 0" }}>Target delivery: <strong style={{ color: ink }}>{deliveryDate}</strong></Text>}
            </Section>

            <Section style={{ backgroundColor: "#111111", borderRadius: "12px", padding: "20px", marginBottom: "18px" }}>
              <Text style={{ color: "#D1D5DB", fontSize: "10px", fontWeight: 700, letterSpacing: "1.4px", margin: "0 0 7px" }}>TOTAL INVOICE AMOUNT</Text>
              <Heading style={{ color: "#FFFFFF", fontSize: "29px", lineHeight: "36px", margin: "0 0 17px" }}>{total || "KES 0"}</Heading>
              <Hr style={{ borderColor: "#3B3B3B", margin: "0 0 13px" }} />
              <Text style={{ color: "#E5E7EB", fontSize: "12px", lineHeight: "20px", margin: "5px 0" }}>Deposit due to commence: <strong style={{ color: "#FFFFFF" }}>{deposit || "—"}</strong></Text>
              <Text style={{ color: "#E5E7EB", fontSize: "12px", lineHeight: "20px", margin: "5px 0" }}>Remaining balance: <strong style={{ color: "#FFFFFF" }}>{balance || "—"}</strong></Text>
            </Section>

            <Section style={{ border: "1px solid " + line, borderRadius: "12px", padding: "16px 18px", margin: "20px 0" }}>
              <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 7px" }}>PAYMENT OPTION · M-PESA BUY GOODS</Text>
              <Heading style={{ color: ink, fontSize: "23px", margin: "0 0 5px" }}>Till number: 4713044</Heading>
              <Text style={{ color: muted, fontSize: "12px", lineHeight: "19px", margin: 0 }}>Use the invoice or project reference as the account/reference where prompted. Please share the M-PESA confirmation so the payment can be matched to your project.</Text>
            </Section>
            <Text style={{ color: ink, fontSize: "15px", fontWeight: 700, margin: "22px 0 7px" }}>Payment terms</Text>
            <Text style={{ color: "#444444", fontSize: "13px", lineHeight: "22px", margin: 0 }}>{paymentTerms || "Please follow the agreed payment plan shown above."}</Text>
            <Text style={{ color: muted, fontSize: "11px", lineHeight: "19px", margin: "17px 0 0" }}>This invoice records the agreed project charges and payment terms. It is not a payment receipt. A separate receipt will be emailed after each successful M-PESA payment has been verified.</Text>

            <Hr style={{ borderColor: line, margin: "27px 0 17px" }} />
            <Text style={{ color: muted, fontSize: "11px", lineHeight: "19px", margin: 0 }}>
              <strong style={{ color: ink }}>Muchera Origin</strong><br />
              Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Nairobi, Kenya<br />
              <a href="https://muchera.co.ke" style={{ color: ink, textDecoration: "underline" }}>muchera.co.ke</a>
            </Text>
            <Text style={{ color: muted, fontSize: "12px", margin: "14px 0 0" }}>Thank you for choosing Muchera Origin.</Text>
          </Section>
        </Container>
        <Text style={{ color: "#98A2B3", fontSize: "10px", textAlign: "center", margin: "16px 0 0" }}>© Muchera Origin · Digital Creative Services and Print</Text>
      </Body>
    </Html>
  );
}

export const template = {
  component: ProjectInvoiceEmail,
  subject: (data: Record<string, any>) => "Invoice " + (data["invoiceNumber"] || "") + " | MUCHERA ORIGIN",
  displayName: "Project invoice",
  previewData: {
    name: "Alex",
    invoiceNumber: "MUCH-INV-141D14EE",
    issueDate: "7 Dec 2026",
    projectTitle: "Brand identity",
    projectReference: "MUCH-141D14EE",
    scope: "Brand identity design and final logo files.",
    deliveryDate: "21 Dec 2026",
    total: "KES 30,000",
    deposit: "KES 15,000",
    balance: "KES 15,000",
    paymentTerms: "50% deposit is due upon acceptance. The remaining 50% is due before final delivery.",
  },
} satisfies TemplateEntry;
