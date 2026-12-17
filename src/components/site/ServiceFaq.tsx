import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { StudioService } from "@/lib/service-catalog";
import { serviceFaqs } from "@/lib/service-faqs";

const mapsUrl = "https://maps.app.goo.gl/MT26hwy7cs2oDkgE9";

export function ServiceFaq({ service }: { service: StudioService }) {
  const faqs = serviceFaqs(service);
  return (
    <section className="border-t border-line py-10" aria-labelledby="service-faq-heading">
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-widest text-service-accent">Nairobi service information</p>
        <h2 id="service-faq-heading" className="mt-3 font-display text-2xl font-bold sm:text-3xl">
          {service.name} in Nairobi — frequently asked questions
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Helpful answers about ordering, turnaround, delivery and working with MUCHERA ORIGIN across Nairobi.
        </p>
        <Accordion type="single" collapsible className="mt-6">
          {faqs.map((faq, index) => (
            <AccordionItem key={faq.question} value={`faq-${index}`}>
              <AccordionTrigger className="text-left text-sm sm:text-base">{faq.question}</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {faq.answer.split(mapsUrl).map((part, i, all) => (
                  <span key={i}>{part}{i < all.length - 1 && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-service-accent underline underline-offset-4">open Google Maps directions</a>}</span>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-service-accent underline underline-offset-4">Directions to our Ngara studio</a>
          <a href="https://wa.me/254769938095" target="_blank" rel="noopener noreferrer" className="font-medium text-service-accent underline underline-offset-4">Ask us on WhatsApp</a>
        </div>
      </div>
    </section>
  );
}
