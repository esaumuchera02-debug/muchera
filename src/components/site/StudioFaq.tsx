import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { paymentMethods } from "@/lib/payment-methods";

const faqs = [
  { q: "Which file formats do you accept?", a: "PDF is best for printing. We also accept Word, PowerPoint, JPG, PNG, AI and PSD files. Send them on WhatsApp or upload them with your order." },
  { q: "How long does printing take?", a: "Standard jobs take about 3 days. Express (2 days) and Rush (24 hours, Nairobi only) are available for an extra charge." },
  { q: "Do you deliver?", a: "Collection in Nairobi is free. Delivery within Nairobi and outside Nairobi is available, with the fee confirmed on WhatsApp." },
  { q: "How do I pay?", a: `We accept ${paymentMethods.join(", ")}. Payment instructions are confirmed with you on WhatsApp before printing or designing begins.` },
  { q: "Can you design my artwork?", a: "Yes. Choose \"I need design assistance\" on any printing order, or request a quote from the Graphic Design studio." },
];

export function StudioFaq() {
  return (
    <section className="deferred-render-section catalog-container py-12" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="font-display text-3xl font-bold">Frequently asked questions</h2>
      <Accordion type="single" collapsible className="mt-6">
        {faqs.map((f) => (
          <AccordionItem key={f.q} value={f.q}>
            <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
