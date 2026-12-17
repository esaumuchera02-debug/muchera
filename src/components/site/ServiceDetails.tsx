import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { serviceEditorial } from "@/lib/service-editorial";
import { serviceCatalog, type StudioService } from "@/lib/service-catalog";
import { contact } from "@/lib/site";
import { ServiceFaq } from "./ServiceFaq";

const serviceRoutes = {
  design: "/services/design/$service",
  printing: "/services/printing/$service",
  motion: "/services/motion/$service",
} as const;

export function ServiceDetails({ service }: { service: StudioService }) {
  const entry = serviceEditorial[service.slug];
  if (!entry) return <ServiceFaq service={service} />;
  const [topic, , , details, question, answer, relatedSlugs] = entry;
  const related = relatedSlugs.flatMap((slug) => serviceCatalog.filter((item) => item.slug === slug));
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent(`Hi Muchera, I'd like a quote for ${service.name}.`)}`;

  return (
    <section className="min-w-0 border-t border-line py-10" aria-label={`About ${topic}`}>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl">About {topic}</h2>
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-muted-foreground">{details}</p>
          {["photocopying", "bulk-photocopying", "bulk-photocopy-and-printing"].includes(service.slug) && <p className="mt-4 text-sm"><Link to="/photocopy-prices" className="underline underline-offset-4">See our photocopy price per page guide</Link></p>}
          <p className="mt-4 text-sm text-muted-foreground">
            {service.department === "printing"
              ? "Based in Nairobi, Kenya. Confirm collection or delivery details with the studio."
              : "Based in Nairobi, Kenya. Share your brief and agree on digital delivery with the studio."}
          </p>
        </div>
        <div>
          <h2 className="font-display text-2xl">Questions about {topic.toLowerCase()}</h2>
          <h3 className="mt-4 text-sm font-semibold">{question}</h3>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{answer}</p>
        </div>
      </div>
      <ServiceFaq service={service} />
      <h2 className="mt-8 font-display text-xl">Related services</h2>
      <ul className="mt-3 grid gap-x-4 sm:grid-cols-3">
        {related.map((item) => (
          <li key={item.slug} className="border-t border-line">
            <Link to={serviceRoutes[item.department]} params={{ service: item.slug }} className="flex items-start justify-between gap-3 py-4 text-sm font-semibold">
              {serviceEditorial[item.slug]?.[0] ?? item.name}<ArrowUpRight className="h-4 w-4 shrink-0 text-service-accent" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button asChild variant="brand-outline" className="h-auto min-h-10 whitespace-normal">
          <a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Ask for a quote on WhatsApp</a>
        </Button>
        <Link to="/contact" className="text-sm font-medium underline underline-offset-4">Contact the studio</Link>
      </div>
    </section>
  );
}
