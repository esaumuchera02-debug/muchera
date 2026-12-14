import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { contact } from "@/lib/site";

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () => pageHead("/terms", "Terms of Service | MUCHERA ORIGIN", "Terms for using Muchera Origin's website, requesting creative services and placing print orders."),
  component: TermsPage,
});

function TermsPage() {
  return <LegalLayout title="Terms of service" updated="14 December 2026">
    <LegalSection title="1. About these terms">These terms govern use of muchera.co.ke and enquiries or orders made with MUCHERA ORIGIN ("Muchera", "we", "us"). Our published contact details are {contact.email}, {contact.phone}, and {contact.location}. These details do not represent a company registration number or legal entity name.</LegalSection>
    <LegalSection title="2. Quotes and order acceptance">A website enquiry, estimate, cart or WhatsApp draft is not an accepted order or a promise that work has started. We confirm the final scope, specifications, price, taxes if applicable, delivery or collection arrangements and estimated completion date before accepting an order. A contract is formed when we confirm acceptance and any agreed deposit or payment condition is met.</LegalSection>
    <LegalSection title="3. Pricing and additional charges">Prices shown on service pages are starting prices or estimates where stated. A quote may depend on quantity, dimensions, materials, finishing, artwork readiness, delivery location and turnaround. Any delivery, rush, express, design, setup, third-party or other charge must be disclosed and agreed before payment. We will not add undisclosed charges after checkout.</LegalSection>
    <LegalSection title="4. Customer-supplied content">You are responsible for ensuring that you have permission to use text, photographs, logos, fonts and other material supplied to us. You must not submit unlawful, infringing, deceptive or harmful material. You remain responsible for proofreading names, dates, figures, spelling and final artwork details approved for production.</LegalSection>
    <LegalSection title="5. Proofs and production">Where a proof is supplied, review it carefully and approve it in writing before production. Changes requested after approval, or after production begins, may require a revised quote and affect timing. Colours and finishes may vary between screens, materials and print processes; we will explain material limitations where relevant.</LegalSection>
    <LegalSection title="6. Delivery and collection">Delivery availability, charges and estimated timing are confirmed for each order. Delivery estimates may be affected by traffic, courier availability, weather or events outside our reasonable control. Risk and responsibility for collection should be discussed at order confirmation; do not assume an order is complete until we notify you.</LegalSection>
    <LegalSection title="7. Payments">Payment methods displayed at checkout are subject to availability. An M-Pesa STK prompt is a payment request, not proof of successful payment. An order is treated as paid only after payment confirmation is received. Keep your payment confirmation and order reference.</LegalSection>
    <LegalSection title="8. Intellectual property">You retain rights in material you own and provide. Unless separately agreed in writing, payment for a service does not transfer ownership of Muchera's pre-existing tools, templates, working files or third-party licensed assets. The final deliverables and any editable/source files supplied are as stated in the accepted quote.</LegalSection>
    <LegalSection title="9. Acceptable website use">Do not attempt to disrupt the website, access another person's account or project, upload malicious files, misuse forms, or interfere with payment and security systems. We may restrict access where reasonably necessary to protect customers, the website or our services.</LegalSection>
    <LegalSection title="10. Liability and statutory rights">Nothing in these terms excludes or limits rights or remedies that cannot lawfully be excluded under Kenyan law. To the extent permitted by law, we are not responsible for indirect loss arising from customer-supplied errors, unapproved proofs or third-party services outside our control. This clause does not remove responsibility for our own obligations.</LegalSection>
    <LegalSection title="11. Privacy and changes">Our <Link className="underline underline-offset-4" to="/privacy">Privacy Policy</Link> explains how personal information is handled. We may update these terms; the version and update date on this page identify the current website terms. Material changes to an existing order will be discussed with the customer.</LegalSection>
    <LegalSection title="12. Governing law and contact">These terms are governed by the laws of Kenya, subject to mandatory consumer protections. For questions, contact <a className="underline underline-offset-4" href={`mailto:${contact.email}`}>{contact.email}</a>.</LegalSection>
  </LegalLayout>;
}

function LegalLayout({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return <section className="container-x section-y"><div className="max-w-3xl"><p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN / LEGAL</p><h1 className="mt-6 font-display text-4xl sm:text-5xl">{title}</h1><p className="mt-5 text-sm text-muted-foreground">Last updated: {updated}</p><div className="mt-10 space-y-9 text-muted-foreground [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-foreground [&_p]:leading-relaxed">{children}</div></div></section>;
}
function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h2>{title}</h2><p className="mt-3 leading-relaxed">{children}</p></section>;
}
