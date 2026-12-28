import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

type Props = { kind: "client_received" | "admin_received" | "identity_requested" | "identity_otp" | "identity_verified" | "status_update"; name?: string; email?: string; reference?: string; requestType?: string; status?: string; portalUrl?: string; otp?: string; expiresMinutes?: number };

function PrivacyRequestEmail(p: Props) {
  const isAdmin = p.kind === "admin_received" || p.kind === "identity_verified";
  const title = p.kind === "client_received" ? "We received your privacy request" : p.kind === "admin_received" ? "New privacy request received" : p.kind === "identity_requested" ? "Please verify your identity" : p.kind === "identity_otp" ? "Your Muchera verification code" : p.kind === "identity_verified" ? "Client identity confirmed" : "Your privacy request has an update";
  const message = p.kind === "client_received" ? "Your request has been securely recorded. Keep the reference below to check its progress." : p.kind === "admin_received" ? "A new request was submitted through the Muchera Privacy Centre. Please sign in to review it." : p.kind === "identity_requested" ? "The studio asks you to complete email OTP verification for this request. Open your Muchera client portal to start." : p.kind === "identity_otp" ? "Use this one-time code to verify your identity for your Muchera privacy request. Never share this code with anyone." : p.kind === "identity_verified" ? "The client confirmed control of the verified account email associated with this request." : "The studio has updated the status of your privacy request. Sign in to view its latest progress.";
  return <Html lang="en"><Head/><Preview>{title}</Preview><Body style={{backgroundColor:"#F3F4F6",fontFamily:"Arial,Helvetica,sans-serif",padding:"28px 12px",color:"#111111"}}><Container style={{maxWidth:"580px",margin:"0 auto",backgroundColor:"#FFFFFF",border:"1px solid #E7E7EB",borderRadius:"16px",padding:"30px"}}><Text style={{fontSize:"12px",fontWeight:700,letterSpacing:"1.5px"}}>MUCHERA ORIGIN · PRIVACY CENTRE</Text><Heading style={{fontSize:"26px",lineHeight:"34px"}}>{title}</Heading><Text style={{fontSize:"14px",lineHeight:"24px",color:"#444444"}}>{isAdmin ? "Hello Muchera studio," : "Hello "+(p.name || "there") + ","} {message}</Text><div style={{backgroundColor:"#F7F7F9",border:"1px solid #E7E7EB",borderRadius:"10px",padding:"16px",margin:"20px 0"}}><Text style={{fontSize:"10px",fontWeight:700,letterSpacing:"1px",color:"#667085"}}>REQUEST REFERENCE</Text><Heading style={{fontSize:"18px",margin:"4px 0 12px"}}>{p.reference || "See your portal"}</Heading>{p.kind === "identity_otp" ? <Heading style={{fontSize:"32px",letterSpacing:"8px",textAlign:"center",margin:"14px 0"}}>{p.otp}</Heading> : null}{p.kind === "identity_otp" ? <Text style={{fontSize:"12px",color:"#667085",textAlign:"center"}}>Expires in {p.expiresMinutes || 10} minutes · One use only</Text> : null}{p.requestType ? <Text style={{fontSize:"13px",color:"#444444"}}>Request type: {p.requestType}</Text> : null}{p.status ? <Text style={{fontSize:"13px",color:"#444444"}}>Current status: {p.status}</Text> : null}{p.email ? <Text style={{fontSize:"13px",color:"#444444"}}>Requester: {p.email}</Text> : null}</div>{p.kind === "identity_requested" || p.kind === "status_update" ? <Button href={p.portalUrl || "https://muchera.co.ke"} style={{backgroundColor:"#111111",color:"#FFFFFF",borderRadius:"7px",padding:"13px 20px",fontSize:"14px",fontWeight:700}}>{p.kind === "identity_requested" ? "Confirm identity in your portal" : "View request updates"}</Button> : null}<Hr style={{borderColor:"#E7E7EB",margin:"26px 0 16px"}}/><Text style={{fontSize:"11px",lineHeight:"19px",color:"#667085"}}>Muchera Origin · Nairobi, Kenya<br/>This transactional notice relates to a request made through Muchera. If you did not submit it, contact the studio through muchera.co.ke.</Text></Container></Body></Html>;
}

export const template = {
  component: PrivacyRequestEmail,
  subject: (data: Record<string, any>) => ({
    client_received: "We received your privacy request | Muchera Origin",
    admin_received: "New privacy request received | Muchera Origin",
    identity_requested: "Action required: verify your identity | Muchera Origin",
    identity_otp: "Your Muchera verification code | Muchera Origin",
    identity_verified: "Client identity confirmed | Muchera Origin",
    status_update: "Privacy request update | Muchera Origin",
  } as Record<string, string>)[data["kind"]] || "Privacy Centre notification | Muchera Origin",
  displayName: "Privacy request notification",
  previewData: { kind: "client_received", name: "Alex", reference: "MO-PRIVACY-001", requestType: "Access", status: "Received" },
} satisfies TemplateEntry;
