import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { contact } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => pageHead("/privacy", "Privacy & Cookie Choices | MUCHERA ORIGIN", "How MUCHERA ORIGIN handles enquiries, uploaded files, browser storage and visitor analytics, and how to manage your privacy choices."),
  component: PrivacyPage,
});
function PrivacyPage() {
  return <section className="container-x section-y"><div className="max-w-3xl">
    <p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN</p>
    <h1 className="mt-6 font-display text-4xl sm:text-5xl">Privacy & cookie choices</h1>
    <p className="mt-5 text-sm text-muted-foreground">Updated 30 November 2026</p>
    <div className="mt-10 space-y-10 text-muted-foreground [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-foreground [&_p]:mt-4 [&_p]:leading-relaxed">
      <section><h2>Enquiries and files</h2><p>When you request a quote, we receive the contact details, service specifications and files you choose to submit. We use them to respond and prepare your project quotation. Submissions and attachments are stored privately through Lovable Cloud and are available to authorised studio administrators, not other visitors. Contact us to request access, correction or deletion of your enquiry information.</p></section>
      <section><h2>Browser storage and sign-in</h2><p>Your browser remembers your privacy choices and unsent print basket so they remain available across page visits. Uploaded artwork is not stored in the basket. Privacy acceptance lasts up to 12 months; refusals may be requested again after about six months without automatically allowing tracking. Studio administrator sign-in also stores session information in the browser. These necessary functions are separate from optional analytics.</p></section>
      <section><h2>Visitor analytics</h2><p>For visitors in the EU/EEA, the UK, Switzerland and all of Canada, and visitors whose location cannot be determined, clicks are measured only after accepting analytics. Elsewhere clicks may be measured unless analytics is rejected. A browser’s Global Privacy Control signal prevents click tracking, even after acceptance. You can change your choice using Cookie settings in the footer.</p><p>Page visits, time on page, page speed and errors continue to be recorded for every visitor, without cookies and without identifying anyone. Analytics also records visited pages, referral sources, country, browser, operating system and device type. It uses no cookies, stores nothing on your device, does not keep IP addresses and cannot recognise returning visitors. Detailed data is kept for 90 days and daily summaries for a year.</p><p>Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Lovable’s privacy policy</a> explains how it handles it.</p></section>
      <section><h2>External services</h2><p>WhatsApp, Fiverr, Upwork and other external links take you to services with their own privacy policies. WhatsApp order links contain the service specifications shown in your draft; you choose whether to send the message. Fonts and media are loaded from external hosting providers, which receive the requests needed to deliver them. No advertising pixels are currently installed in the website code.</p></section>
      <section><h2>AI project briefs</h2><p>If you use the project brief assistant, your description is sent through Lovable AI Gateway to an AI model to recommend a studio service and draft a brief. Do not include confidential material or sensitive personal information. Generating a recommendation does not save a project or enquiry. You can send your brief on WhatsApp or choose to submit it privately through the Client Portal. AI suggestions may be incomplete or inaccurate; the studio confirms scope, pricing and availability with you.</p></section>
      <section><h2>Private client projects</h2><p>When you submit a project, your brief, contact details, progress notes and delivery files are saved privately for your account and authorised studio administrators. Other clients cannot access your project. Sign-in stores session information in your browser. An AI brief selected for submission is held temporarily in this browser tab and removed after successful submission. Delivery files are downloaded through your signed-in account, not public file links. Contact the studio to request access, correction or deletion of project information.</p></section>
      <section><h2>Contact</h2><p>For privacy questions, contact MUCHERA ORIGIN in {contact.location} at <a href={`mailto:${contact.email}`} className="break-all underline underline-offset-4">{contact.email}</a>.</p></section>
    </div>
  </div></section>;
}
