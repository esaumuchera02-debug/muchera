import { Body, Container, Head, Heading, Hr, Html, Img, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

type Item = { name: string; quantity: number; unit: string };
type Props = {
  kind: "confirmation" | "admin" | "receipt" | "status";
  name?: string;
  email?: string;
  phone?: string;
  orderNumber: string;
  items?: Item[];
  amount?: number;
  receipt?: string;
  message?: string;
  trackingUrl?: string;
};

const ink = "#111111";
const muted = "#667085";
const line = "#E7E7EB";
const accent = "#6D5CE8";
const logoUrl = "https://muchera.co.ke/muchera-logo-email.png";
const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");

function PrintOrderEmail(p: Props) {
  const title =
    p.kind === "admin" ? "New online print order" :
    p.kind === "receipt" ? "Payment received" :
    p.kind === "status" ? "Your order has been updated" :
    "We’ve received your print order";

  const intro =
    p.kind === "admin" ? "A new online print order has been placed. Review the details in your Muchera studio dashboard." :
    p.kind === "receipt" ? "Safaricom has confirmed your M-Pesa payment. Keep this email for your records." :
    p.kind === "status" ? (p.message || "There is an update on your print order.") :
    "Your order has been saved. We’ll email you again when your M-Pesa payment is confirmed.";

  return (
    <Html lang="en">
      <Head />
      <Preview>{title} · {p.orderNumber}</Preview>
      <Body style={{ backgroundColor: "#F3F4F6", color: ink, fontFamily: "Arial, Helvetica, sans-serif", padding: "28px 12px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto", backgroundColor: "#FFFFFF", border: "1px solid " + line, borderRadius: "16px", overflow: "hidden" }}>
          <Section style={{ backgroundColor: "#111111", padding: "26px 30px 24px" }}>
            <Section style={{ display: "inline-block", backgroundColor: "#111111", borderRadius: "10px", padding: "10px 14px" }}>
              <Img src={logoUrl} alt="Muchera Origin" width="168" style={{ display: "block", width: "168px", height: "auto", maxHeight: "68px", objectFit: "contain" }} />
            </Section>
            <Text style={{ color: "#D1D5DB", fontSize: "10px", fontWeight: 700, letterSpacing: "2px", margin: "13px 0 0" }}>PRINT STUDIO  ·  NAIROBI</Text>
          </Section>

          <Section style={{ padding: "32px 30px 28px" }}>
            <Text style={{ color: accent, fontSize: "10px", fontWeight: 700, letterSpacing: "1.8px", margin: "0 0 9px" }}>MUCHERA ORIGIN  /  ONLINE PRINTING</Text>
            <Heading style={{ color: ink, fontSize: "27px", lineHeight: "34px", fontWeight: 700, margin: "0 0 13px" }}>{title}</Heading>
            <Text style={{ color: "#444444", fontSize: "14px", lineHeight: "23px", margin: "0 0 22px" }}>
              {p.kind !== "admin" ? "Hi " + (p.name || "there") + ", " : ""}{intro}
            </Text>

            <Section style={{ backgroundColor: "#F7F7F9", border: "1px solid " + line, borderRadius: "12px", padding: "18px 20px", margin: "0 0 20px" }}>
              <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.4px", margin: "0 0 7px" }}>ORDER REFERENCE</Text>
              <Heading style={{ color: ink, fontSize: "21px", lineHeight: "27px", margin: 0 }}>{p.orderNumber}</Heading>
              {p.kind === "receipt" && <Text style={{ color: "#444444", fontSize: "13px", margin: "10px 0 0" }}>M-Pesa receipt: <strong>{p.receipt || "—"}</strong></Text>}
            </Section>

            {(p.kind === "admin" || p.kind === "confirmation") && (
              <Section style={{ border: "1px solid " + line, borderRadius: "12px", padding: "17px 19px", marginBottom: "20px" }}>
                <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 9px" }}>CUSTOMER DETAILS</Text>
                <Text style={{ color: ink, fontSize: "13px", lineHeight: "22px", margin: 0 }}>
                  <strong>{p.name || "—"}</strong><br />
                  {p.email || "—"}<br />
                  {p.phone || "—"}
                </Text>
                {p.kind === "admin" && <Text style={{ color: muted, fontSize: "12px", lineHeight: "19px", margin: "12px 0 0" }}>Please review and process this order in the Muchera admin dashboard.</Text>}
              </Section>
            )}

            {p.items?.length ? (
              <Section style={{ margin: "4px 0 20px" }}>
                <Text style={{ color: muted, fontSize: "10px", fontWeight: 700, letterSpacing: "1.3px", margin: "0 0 8px" }}>ORDER SUMMARY</Text>
                {p.items.map((item, index) => (
                  <Section key={index} style={{ borderBottom: "1px solid " + line, padding: "10px 0" }}>
                    <Text style={{ color: ink, fontSize: "13px", lineHeight: "19px", margin: 0 }}>{item.name}</Text>
                    <Text style={{ color: muted, fontSize: "12px", margin: "3px 0 0" }}>{item.quantity} {item.unit}</Text>
                  </Section>
                ))}
              </Section>
            ) : null}

            {typeof p.amount === "number" && (
              <Section style={{ backgroundColor: "#111111", borderRadius: "12px", padding: "19px 20px", margin: "0 0 18px" }}>
                <Text style={{ color: "#D1D5DB", fontSize: "10px", fontWeight: 700, letterSpacing: "1.4px", margin: "0 0 7px" }}>{p.kind === "receipt" ? "AMOUNT PAID" : "ORDER TOTAL"}</Text>
                <Heading style={{ color: "#FFFFFF", fontSize: "27px", lineHeight: "34px", margin: 0 }}>{money(p.amount)}</Heading>
                {p.kind === "receipt" && <Text style={{ color: "#A7F3D0", fontSize: "11px", fontWeight: 700, letterSpacing: "1px", margin: "8px 0 0" }}>PAYMENT CONFIRMED</Text>}
              </Section>
            )}

            {p.kind === "confirmation" && p.trackingUrl && (
              <Section style={{ backgroundColor: "#F7F7F9", border: "1px solid " + line, borderRadius: "12px", padding: "18px 20px", margin: "0 0 20px" }}>
                <Heading style={{ color: ink, fontSize: "17px", lineHeight: "23px", margin: "0 0 8px" }}>Track your order</Heading>
                <Text style={{ color: muted, fontSize: "12px", lineHeight: "19px", margin: "0 0 13px" }}>Use your private tracking link to check payment and production progress at any time. No sign-in is required.</Text>
                <Text style={{ margin: 0 }}><a href={p.trackingUrl} style={{ display: "inline-block", backgroundColor: "#111111", color: "#FFFFFF", borderRadius: "999px", padding: "12px 18px", fontSize: "13px", fontWeight: 700, textDecoration: "none" }}>View order status</a></Text>
              </Section>
            )}

            {p.kind === "confirmation" && (
              <Text style={{ color: muted, fontSize: "12px", lineHeight: "20px", margin: "18px 0 0" }}>
                This email confirms that we received your order; it does not confirm payment. Your payment receipt will follow after Safaricom verifies the M-Pesa transaction.
              </Text>
            )}

            <Hr style={{ borderColor: line, margin: "27px 0 17px" }} />
            <Text style={{ color: muted, fontSize: "11px", lineHeight: "19px", margin: 0 }}>
              <strong style={{ color: ink }}>Muchera Origin</strong><br />
              Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Nairobi, Kenya<br />
              <a href="https://muchera.co.ke" style={{ color: ink, textDecoration: "underline" }}>muchera.co.ke</a> · Reply to this email if you need assistance.
            </Text>
          </Section>
        </Container>
        <Text style={{ color: "#98A2B3", fontSize: "10px", lineHeight: "16px", textAlign: "center", margin: "16px 0 0" }}>© Muchera Origin · Digital Creative Services and Print</Text>
      </Body>
    </Html>
  );
}

const component = (kind: Props["kind"]) => function Email(props: Omit<Props, "kind">) {
  return <PrintOrderEmail {...props} kind={kind} />;
};

export const confirmationTemplate = {
  component: component("confirmation"),
  subject: (data: Record<string, any>) => "Order received · " + data["orderNumber"] + " | Muchera Origin",
  displayName: "Print order confirmation",
  previewData: { name: "Esau", orderNumber: "MOR-261208-ABC123", items: [{ name: "Business cards", quantity: 100, unit: "pcs" }], amount: 1200 },
} satisfies TemplateEntry;

export const adminTemplate = {
  component: component("admin"),
  subject: (data: Record<string, any>) => "New online print order · " + data["orderNumber"],
  displayName: "Admin new print order",
  previewData: { name: "Customer", email: "customer@example.com", phone: "+254700000000", orderNumber: "MOR-261208-ABC123", items: [{ name: "Flyers", quantity: 100, unit: "pcs" }], amount: 1500 },
} satisfies TemplateEntry;

export const receiptTemplate = {
  component: component("receipt"),
  subject: (data: Record<string, any>) => "M-Pesa receipt · " + (data["receipt"] || data["orderNumber"]) + " | Muchera Origin",
  displayName: "Print order M-Pesa receipt",
  previewData: { name: "Customer", orderNumber: "MOR-261208-ABC123", amount: 1500, receipt: "QAB123XYZ" },
} satisfies TemplateEntry;

export const statusTemplate = {
  component: component("status"),
  subject: (data: Record<string, any>) => "Print order update · " + data["orderNumber"] + " | Muchera Origin",
  displayName: "Print order status update",
  previewData: { name: "Customer", orderNumber: "MOR-261208-ABC123", message: "Your order is ready for collection." },
} satisfies TemplateEntry;
