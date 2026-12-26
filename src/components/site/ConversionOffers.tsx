import { ArrowUpRight, MessageCircle, PackageCheck, Sparkles } from "lucide-react";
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
    detail: "Banner, flyers and badges for your next event.",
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
    "Please confirm the final specifications, production turnaround and payment options before I place the order.",
  ].join("\n");
  return `${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function ConversionOffers() {
  const [featured, ...compact] = bundles;
  return (
    <section aria-labelledby="conversion-bundles-title" className="border-y border-line bg-paper-2/60 py-9 sm:py-12">
      <div className="container-x">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">READY-MADE PRINT SOLUTIONS</p>
            <h2 id="conversion-bundles-title" className="font-display text-2xl tracking-tight sm:text-3xl">More done in <span className="text-service-accent">one order.</span></h2>
          </div>
          <Link to="/services/printing/$service" params={{ service: "print-bundles-and-packages" }} className="shrink-0 text-xs font-semibold underline underline-offset-4 transition-colors hover:text-service-accent">View all bundle details <ArrowUpRight className="inline h-3.5 w-3.5" /></Link>
        </div>
        <p className="mb-5 max-w-2xl text-xs leading-5 text-muted-foreground">Thoughtful combinations for launches, events and everyday business operations. We confirm specifications, turnaround and payment details with you before production.</p>

        <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="group grid min-w-0 overflow-hidden rounded-2xl border border-line bg-paper transition duration-300 hover:border-teal-500/45 hover:shadow-[0_14px_42px_-28px_rgba(20,184,166,0.35)] md:grid-cols-[0.9fr_1.1fr]">
            <div className="relative min-h-52 overflow-hidden bg-paper-2 md:min-h-[340px]">
              <img src={featured.image} alt={featured.imageAlt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]" />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1.5 text-[9px] font-bold tracking-[.16em] text-white backdrop-blur-md"><Sparkles className="h-3 w-3" /> MOST POPULAR</span>
            </div>
            <div className="flex min-w-0 flex-col p-5 sm:p-6">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-muted-foreground">01 / START YOUR BRAND</p>
              <h3 className="mt-2 text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{featured.name}</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{featured.detail}</p>
              <p className="mt-4 text-2xl font-bold tracking-tight text-service-accent">{featured.price}</p>
              <ul className="mt-4 grid flex-1 grid-cols-1 gap-x-3 gap-y-2 border-t border-line pt-4 sm:grid-cols-2">
                {featured.items.map(item => <li key={item} className="flex min-w-0 gap-2 text-xs leading-5"><span className="shrink-0 font-bold text-service-accent">✓</span><span>{item}</span></li>)}
              </ul>
              <a href={bundleLink(featured.name, featured.items, featured.price)} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-paper transition hover:bg-service-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent focus-visible:ring-offset-2">
                Enquire on WhatsApp <MessageCircle className="h-3.5 w-3.5" /><ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>

          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {compact.map((bundle, index) => (
              <article key={bundle.name} className="group grid min-w-0 grid-cols-[104px_minmax(0,1fr)] overflow-hidden rounded-2xl border border-line bg-paper transition duration-300 hover:border-teal-500/45 hover:shadow-[0_12px_34px_-26px_rgba(20,184,166,0.35)] sm:grid-cols-[112px_minmax(0,1fr)] lg:min-h-[164px]">
                <div className="relative min-h-full overflow-hidden bg-paper-2">
                  <img src={bundle.image} alt={bundle.imageAlt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                </div>
                <div className="flex min-w-0 flex-col justify-center p-3.5 sm:p-4">
                  <p className="text-[9px] font-bold uppercase tracking-[.14em] text-muted-foreground">0{index + 2} / BUSINESS BUNDLE</p>
                  <h3 className="mt-1.5 text-sm font-semibold leading-snug tracking-tight">{bundle.name}</h3>
                  <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{bundle.items.join(" · ")}</p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-service-accent">{bundle.price}</span>
                    <a href={bundleLink(bundle.name, bundle.items, bundle.price)} target="_blank" rel="noopener noreferrer" aria-label={`Enquire about ${bundle.name} on WhatsApp`} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[10px] font-semibold transition hover:border-service-accent hover:text-service-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent"><MessageCircle className="h-3 w-3" /> Enquire <ArrowUpRight className="h-3 w-3" /></a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 text-[10px] leading-5 text-muted-foreground"><PackageCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /><p>Displayed package prices are indicative. Final scope, materials, artwork, turnaround, delivery, applicable taxes and payment terms are confirmed in your written quotation before production.</p></div>
      </div>
    </section>
  );
}
