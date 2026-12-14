import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { contact } from "@/lib/site";

export const Route = createFileRoute("/refunds")({
  staticData: { sitemap: true },
  head: () => pageHead("/refunds", "Refunds, Cancellations & Returns | MUCHERA ORIGIN", "How to request a cancellation, correction, replacement or refund for Muchera Origin print and creative orders."),
  component: RefundsPage,
});

function RefundsPage() {
  return <section className="container-x section-y"><div className="max-w-3xl">
    <p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN / CUSTOMER CARE</p>
    <h1 className="mt-6 font-display text-4xl sm:text-5xl">Refunds & cancellations</h1>
    <p className="mt-5 text-sm text-muted-foreground">Last updated: 14 December 2026</p>
    <div className="mt-10 space-y-9 text-muted-foreground [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-foreground [&_p]:mt-3 [&_p]:leading-relaxed [&_li]:mt-2">
      <section><h2>Our commitment</h2><p>If an order is incorrect, defective or materially different from the specifications we agreed, contact us promptly. We will review the issue and discuss an appropriate remedy, which may include correction, reprint, replacement, partial refund or refund, depending on the circumstances and applicable law. Nothing in this policy limits statutory consumer rights.</p></section>
      <section><h2>Before production begins</h2><p>You may request cancellation before production or substantive creative work begins. We will confirm whether cancellation is possible and refund any amount due after accounting only for work already performed, materials or third-party costs that were disclosed and reasonably incurred for your order, where permitted by law.</p></section>
      <section><h2>After production or work has started</h2><p>Printed goods and custom creative work are made to customer specifications. Once production or work has started, cancellation may not be possible without costs. If you believe the work is faulty or does not match the approved specification, contact us with your order reference and clear photographs or a description. We will investigate rather than automatically reject a complaint because an item is customised.</p></section>
      <section><h2>Deposits and design work</h2><p>Any deposit, milestone or non-refundable third-party cost must be clearly stated and agreed in the quote before payment. A deposit is not automatically forfeited. If a project is cancelled, we will assess work completed, costs incurred and the agreed milestones, and communicate any refund due.</p></section>
      <section><h2>Customer-approved artwork</h2><p>Please check proofs, spelling, dates, quantities, colours and supplied details before approval. We may not be responsible for errors that were clearly present in a proof you approved, but we will review each complaint fairly. If the finished item differs from the approved proof or accepted specification because of our error, contact us so we can agree a suitable remedy.</p></section>
      <section><h2>How to request help</h2><p>Email <a className="underline underline-offset-4" href={`mailto:${contact.email}?subject=Order%20support%20or%20refund%20request`}>{contact.email}</a> or call/WhatsApp {contact.phone}. Include your order number, the date of purchase, the issue and the outcome you are requesting. Please contact us as soon as reasonably possible after discovering the issue.</p></section>
      <section><h2>Refund processing</h2><p>Where a refund is approved, we will confirm the amount and method with you. The time it takes to appear depends on the payment provider or bank. We do not ask customers to share their M-Pesa PIN, password or one-time verification code to process a refund.</p></section>
      <section><h2>Related terms</h2><p>Read our <Link className="underline underline-offset-4" to="/terms">Terms of Service</Link> and <Link className="underline underline-offset-4" to="/privacy">Privacy Policy</Link>.</p></section>
    </div>
  </div></section>;
}
