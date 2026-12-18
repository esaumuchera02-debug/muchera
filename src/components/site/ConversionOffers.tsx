import { ArrowUpRight, MessageCircle, PackageCheck } from "lucide-react";
import { contact } from "@/lib/site";
import { Link } from "@tanstack/react-router";
import startupPhoto from "@/assets/sharing/identity-stationery-concept.jpg.asset.json";
import eventPhoto from "@/assets/sharing/roll-up-display-printing.jpg.asset.json";
import stationeryPhoto from "@/assets/sharing/letterheads.jpg.asset.json";

const bundles = [
  {
    name: "Startup Identity & Launch Pack",
    price: "KES 14,500",
    items: ["Logo design", "200 matte-laminated business cards", "Digital letterhead", "Rubber stamp"],
    detail: "A coordinated starter set for a new business.",
    image: startupPhoto.url,
    imageAlt: "Business identity stationery mockup with branded paper goods and business cards",
  },
  {
    name: "Event & Expo Kit",
    price: "KES 11,800",
    items: ["1 roll-up banner", "150 A5 gloss event flyers", "50 lanyard badges"],
    detail: "Core printed materials for an exhibition, launch or event.",
    image: eventPhoto.url,
    imageAlt: "Printed roll-up display banner for an event or exhibition",
  },
  {
    name: "Corporate Stationery Refill",
    price: "Request a quote",
    items: ["2 carbonless receipt / invoice books", "200 letterheads", "200 presentation folders"],
    detail: "A practical stationery restock for an active office.",
    image: stationeryPhoto.url,
    imageAlt: "Corporate letterhead stationery arranged for a business",
  },
] as const;

function bundleLink(name: string, items: readonly string[], price: string) {
  const message = [
    "Hello Muchera Origin, I'd like to enquire about this bundle:",
    name,
    ...items.map((item, index) => `${index + 1}. ${item}`),
    `Displayed bundle price: ${price}`,
    "Please confirm stock, specifications, artwork requirements, production time and final quotation before I pay.",
  ].join("\n");
  return `${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function ConversionOffers() {
  return (
    <section aria-labelledby="conversion-bundles-title" className="border-y border-line bg-paper-2/60 py-12 sm:py-16">
      <div className="container-x">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">READY-MADE PRINT SOLUTIONS</p>
            <h2 id="conversion-bundles-title" className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">More done in <span className="text-service-accent">one order.</span></h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Curated combinations for launches, events and everyday business operations. Send a bundle enquiry and we'll confirm the exact specifications before production.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4"><span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground"><PackageCheck className="h-4 w-4" /> Itemised before confirmation</span><Link to="/services/printing/$service" params={{ service: "print-bundles-and-packages" }} className="text-sm font-semibold underline underline-offset-4">View all bundle details <ArrowUpRight className="inline h-4 w-4" /></Link></div>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {bundles.map((bundle, index) => (
            <article key={bundle.name} className="flex min-w-0 flex-col rounded-2xl border border-line bg-paper p-5 shadow-sm sm:p-6">
              <div className="-mx-5 -mt-5 mb-5 aspect-[16/10] overflow-hidden rounded-t-2xl bg-paper-2 sm:-mx-6 sm:-mt-6">
                <img src={bundle.image} alt={bundle.imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-foreground">0{index + 1} / BUSINESS BUNDLE</p>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{bundle.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{bundle.detail}</p>
              <p className="mt-5 text-2xl font-bold tracking-tight text-service-accent">{bundle.price}</p>
              <ul className="mt-5 flex-1 space-y-3 border-t border-line pt-5">
                {bundle.items.map(item => <li key={item} className="flex gap-2 text-sm"><span className="mt-0.5 text-service-accent">✓</span><span>{item}</span></li>)}
              </ul>
              <a href={bundleLink(bundle.name, bundle.items, bundle.price)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-paper transition hover:opacity-85">
                Enquire on WhatsApp <MessageCircle className="h-4 w-4" /><ArrowUpRight className="h-4 w-4" />
              </a>
            </article>
          ))}
        </div>
        <p className="mt-5 text-xs leading-5 text-muted-foreground">Displayed package prices are indicative bundle offers. Final scope, material specifications, artwork, delivery and any applicable taxes are confirmed in your written quotation before payment.</p>
      </div>
    </section>
  );
}
