import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/site/SectionLabel";
import { BriefAssistant } from "@/components/site/BriefAssistant";
import { StudioContactDetails } from "@/components/site/StudioContactDetails";
import { studioProfileQuery } from "@/lib/studio-profile";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(studioProfileQuery),
  head: () => ({
    ...pageHead("/contact", "Contact MUCHERA ORIGIN | Nairobi Studio Quotes", "Request a quote from MUCHERA ORIGIN in Nairobi for graphic design, printing or video editing. Contact the studio on WhatsApp, by phone or by email."),
    scripts: schemaScript(breadcrumbs({ name: "Contact", path: "/contact" })),
  }),
  component: ContactPage,
});

function ContactPage() {
  return <>
    <section className="contact-page container-x section-y min-h-[70vh]">
      <SectionLabel>Contact / MUCHERA ORIGIN</SectionLabel>
      <h1 className="text-display mt-8 max-w-5xl">Let's make it happen.</h1>
      <p className="mt-8 max-w-2xl text-lg text-muted-foreground">Tell us about your idea. Visit or contact our Ngara studio, or request delivery anywhere in Nairobi.</p>
      <StudioContactDetails />
      <WhatsAppContact />
    </section>
    <div className="contact-brief container-x pb-20"><BriefAssistant /></div>
  </>;
}

function WhatsAppContact() {
  const { data } = useSuspenseQuery(studioProfileQuery);
  return <Button asChild variant="brand" size="xl" className="mt-10 h-auto min-h-14 max-w-full whitespace-normal px-6 py-4 text-center"><a href={`https://wa.me/${data.whatsapp_number}`} target="_blank" rel="noreferrer"><MessageCircle />Message Muchera on WhatsApp</a></Button>;
}
