import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, MapPin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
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
    <section className="contact-page container-x pb-12 pt-10 sm:pb-16 sm:pt-16">
      <Reveal>
      <SectionLabel>Contact / MUCHERA ORIGIN</SectionLabel>
      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7"><h1 className="text-display max-w-4xl">Let's make something that matters.</h1></div>
        <div className="lg:col-span-5"><p className="max-w-xl text-lg leading-relaxed text-muted-foreground">Tell us what you're planning. We'll help you choose the right service, confirm the details and get your project moving.</p><Button asChild variant="brand" size="xl" className="mt-6"><Link to="/services">Explore services <ArrowUpRight /></Link></Button></div>
      </div>
      </Reveal>
    </section>
    <section className="contact-brief container-x pb-16">
      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal className="min-w-0 rounded-2xl border border-line bg-paper p-5 sm:p-8 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold"><MapPin className="h-4 w-4" />Visit or contact the studio</div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Our studio is in Ngara, Nairobi. Delivery can be arranged for other areas after your quote is confirmed.</p>
          <div className="contact-details-wrap"><StudioContactDetails /></div>
          <WhatsAppContact />
        </Reveal>
        <Reveal delay={0.1} id="project-brief" className="min-w-0 scroll-mt-24 rounded-2xl bg-paper-2 p-5 sm:p-8 lg:col-span-7">
          <div className="mb-7"><SectionLabel>Project enquiry</SectionLabel><h2 className="mt-5 font-display text-3xl sm:text-4xl">Let's start with your brief.</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Describe what you need in your own words. The brief assistant can help organise the details before you send them.</p></div>
          <BriefAssistant />
        </Reveal>
      </div>
    </section>
  </>;
}

function WhatsAppContact() {
  const { data } = useSuspenseQuery(studioProfileQuery);
  return <Button asChild variant="brand" size="xl" className="mt-7 h-auto min-h-14 w-full whitespace-normal"><a href={`https://wa.me/${data.whatsapp_number}`} target="_blank" rel="noreferrer"><MessageCircle />Message Muchera on WhatsApp</a></Button>;
}
