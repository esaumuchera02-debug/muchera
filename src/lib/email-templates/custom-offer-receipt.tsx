import { Body, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

type Item = { description: string; quantity: number; unitPrice: number };
type Props = {
  name?: string;
  offerNumber: string;
  items: Item[];
  subtotal: number;
  discount: number;
  amount: number;
  paymentMethod: string;
  receipt?: string;
  paymentDate: string;
};

const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");
const ink = "#171717";
const muted = "#667085";
const line = "#E7E7EB";

function CustomOfferReceiptEmail(p: Props) {
  return <Html lang="en">
    <Head />
    <Preview>Payment receipt · {p.offerNumber} | Muchera Origin</Preview>
    <Body style={{ backgroundColor: "#F3F4F6", color: ink, fontFamily: "Arial, Helvetica, sans-serif", padding: "28px 12px" }}>
      <Container style={{ maxWidth: "600px", margin: "0 auto", backgroundColor: "#FFFFFF", border: "1px solid " + line, borderRadius: "16px", overflow: "hidden" }}>
        <Section style={{ backgroundColor: "#111111", padding: "26px 30px" }}>
          <Text style={{ color: "#FFFFFF", fontSize: "18px", fontWeight: 700, letterSpacing: "2px", margin: 0 }}>MUCHERA ORIGIN</Text>
          <Text style={{ color: "#D1D5DB", fontSize: "10px", letterSpacing: "2px", margin: "8px 0 0" }}>DIGITAL CREATIVE SERVICES & PRINT</Text>
        </Section>
        <Section style={{ padding: "30px" }}>
          <Text style={{ color: "#6D5CE8", fontSize: "10px", fontWeight: 700, letterSpacing: "1.5px" }}>PAYMENT CONFIRMATION</Text>
          <Heading style={{ fontSize: "27px", margin: "8px 0 10px" }}>Your receipt</Heading>
          <Text style={{ color: muted, fontSize: "14px", lineHeight: "23px" }}>Hi {p.name || "there"}, your payment has been recorded and confirmed. Keep this email for your records.</Text>
          <Section style={{ backgroundColor: "#F7F7F9", border: "1px solid " + line, borderRadius: "12px", padding: "16px 18px", margin: "22px 0" }}>
            <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.2px", margin: "0 0 6px" }}>RECEIPT REFERENCE</Text>
            <Heading style={{ fontSize: "21px", margin: 0 }}>{p.offerNumber}</Heading>
            <Text style={{ color: muted, fontSize: "12px", margin: "8px 0 0" }}>{p.paymentDate}</Text>
          </Section>
          <Text style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "1px", color: muted }}>SERVICE BREAKDOWN</Text>
          {p.items.map((item, index) => <Section key={index} style={{ borderBottom: "1px solid " + line, padding: "10px 0" }}>
            <Text style={{ margin: 0, fontSize: "13px", fontWeight: 600 }}>{item.description}</Text>
            <Text style={{ margin: "4px 0 0", color: muted, fontSize: "12px" }}>{item.quantity} × {money(item.unitPrice)} <span style={{ float: "right", color: ink, fontWeight: 600 }}>{money(item.quantity * item.unitPrice)}</span></Text>
          </Section>)}
          <Section style={{ marginTop: "18px" }}>
            <Text style={{ fontSize: "13px", margin: "7px 0" }}>Subtotal: <strong>{money(p.subtotal)}</strong></Text>
            <Text style={{ fontSize: "13px", margin: "7px 0" }}>Discount: <strong>−{money(p.discount)}</strong></Text>
          </Section>
          <Section style={{ backgroundColor: "#111111", borderRadius: "12px", padding: "18px 20px", marginTop: "16px" }}>
            <Text style={{ color: "#D1D5DB", fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 6px" }}>TOTAL PAID</Text>
            <Heading style={{ color: "#FFFFFF", fontSize: "28px", margin: 0 }}>{money(p.amount)}</Heading>
          </Section>
          <Text style={{ fontSize: "12px", color: muted, lineHeight: "21px" }}>Payment method: {p.paymentMethod.replaceAll("_", " ").toUpperCase()}</Text>
          {p.receipt ? <Text style={{ fontSize: "12px", color: muted }}>M-PESA receipt: <strong style={{ color: ink }}>{p.receipt}</strong></Text> : null}
          <Hr style={{ borderColor: line, margin: "24px 0 16px" }} />
          <Text style={{ color: muted, fontSize: "11px", lineHeight: "19px" }}>Muchera Origin · Nairobi, Kenya<br/><a href="https://muchera.co.ke" style={{ color: ink }}>muchera.co.ke</a><br/>Thank you for choosing Muchera Origin.</Text>
        </Section>
      </Container>
    </Body>
  </Html>;
}

export const template = {
  component: CustomOfferReceiptEmail,
  subject: (data: Record<string, any>) => "Payment receipt · " + data["offerNumber"] + " | Muchera Origin",
  displayName: "Custom offer payment receipt",
  previewData: {
    name: "Alex", offerNumber: "MO-CO-261209-ABC123",
    items: [{ description: "Brand identity design", quantity: 1, unitPrice: 15000 }, { description: "Social media posters", quantity: 3, unitPrice: 1500 }],
    subtotal: 19500, discount: 500, amount: 19000, paymentMethod: "mpesa",
    receipt: "QAB123XYZ", paymentDate: "9 Dec 2026, 3:30 PM EAT",
  },
} satisfies TemplateEntry;
