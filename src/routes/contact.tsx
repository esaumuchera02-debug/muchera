import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { contact } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { SectionLabel } from "@/components/site/SectionLabel";
import { BriefAssistant } from "@/components/site/BriefAssistant";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/contact", "Contact MUCHERA ORIGIN | Nairobi Studio Quotes", "Request a quote from MUCHERA ORIGIN in Nairobi for graphic design, printing or video editing. Contact the studio on WhatsApp, by phone or by email."),
    scripts: schemaScript(breadcrumbs({ name: "Contact", path: "/contact" })),
  }),
  component: () => <><section className="container-x section-y min-h-[70vh]"><SectionLabel>Contact / MUCHERA ORIGIN</SectionLabel><h1 className="text-display mt-8 max-w-5xl">Let's make it happen.</h1><p className="mt-8 text-lg text-muted-foreground">Tell us about your idea. We're based in {contact.location}.</p><Button asChild variant="brand" size="xl" className="mt-10 h-auto min-h-14 max-w-full whitespace-normal px-6 py-4 text-center"><a href={contact.whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Message Muchera on WhatsApp</a></Button><a href={`mailto:${contact.email}`} className="mt-8 block break-all text-muted-foreground hover:text-ink">{contact.email}</a><a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="mt-3 block text-muted-foreground hover:text-ink">{contact.phone}</a></section><div className="container-x pb-20"><BriefAssistant /></div></>,
});
