import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, MapPin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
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
    <section className="contact-page container-x pb-12 pt-10 sm:pb-16 sm:pt-16">
      <Reveal>
      <SectionLabel>Contact / MUCHERA ORIGIN</SectionLabel>
      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7"><h1 className="text-display max-w-4xl">Let's make something that matters.</h1></div>
        <div className="lg:col-span-5"><p className="max-w-xl text-lg leading-relaxed text-muted-foreground">Find the studio, check our opening hours or talk to us directly. For a new booking, use the guided project starter.</p><Button asChild variant="brand" size="xl" className="mt-6"><Link to="/start-project">Start a project <ArrowUpRight /></Link></Button></div>
      </div>
      </Reveal>
    </section>

  </>;
}

function WhatsAppContact() {
  const { data } = useSuspenseQuery(studioProfileQuery);
  return <Button asChild variant="brand" size="xl" className="mt-7 h-auto min-h-14 w-full whitespace-normal"><a href={`https://wa.me/${data.whatsapp_number}`} target="_blank" rel="noreferrer"><MessageCircle />Message Muchera on WhatsApp</a></Button>;
}
