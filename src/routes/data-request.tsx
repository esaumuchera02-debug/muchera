import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { contact } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";

export const Route = createFileRoute("/data-request")({
  staticData: { sitemap: true },
  head: () => pageHead("/data-request", "Personal Data Request | MUCHERA ORIGIN", "Contact Muchera Origin to request access, correction, restriction or deletion of personal information."),
  component: DataRequestPage,
});

function DataRequestPage() {
  const subject = encodeURIComponent("Personal data rights request");
  const body = encodeURIComponent("Hello Muchera Origin,\n\nI would like to make the following personal data request (access, correction, objection, restriction or deletion):\n\nName used with Muchera:\nEmail or phone associated with the record:\nOrder/enquiry reference (if available):\nRequest details:\n\nI understand Muchera may contact me to verify my identity before acting.\n");
  return <section className="container-x section-y"><div className="max-w-2xl">
    <p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN / PRIVACY</p>
    <h1 className="mt-6 font-display text-4xl sm:text-5xl">Your personal data rights</h1>
    <p className="mt-5 text-muted-foreground leading-relaxed">You can ask us to explain how we use your personal information, provide access, correct inaccurate details, object to or restrict certain processing, withdraw consent where consent is the basis, or delete information where the law allows.</p>
    <div className="mt-8 space-y-4 rounded-2xl border border-line bg-paper-2 p-5 sm:p-7">
      <h2 className="font-display text-xl text-foreground">Make a request</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">Email us using the button below. Include only enough information for us to locate the relevant record. Please do not send passwords, M-Pesa PINs or one-time codes. We may ask for proportionate identity verification before disclosing or changing personal information.</p>
      <Button asChild variant="brand" size="lg"><a href={`mailto:${contact.email}?subject=${subject}&body=${body}`}><Mail className="mr-2 h-4 w-4" />Email a data request</a></Button>
    </div>
    <div className="mt-8 space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p>We will assess each request under Kenya’s Data Protection Act, 2019. Some information may need to be retained for tax, accounting, payment reconciliation, fraud prevention, legal claims or other legal obligations. If we cannot comply fully, we will explain why and consider whether use can be restricted.</p>
      <p>For more information, read our <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link> or contact {contact.email}.</p>
      <p>You may also raise a complaint with the <a href="https://www.odpc.go.ke/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Office of the Data Protection Commissioner</a>.</p>
    </div>
  </div></section>;
}