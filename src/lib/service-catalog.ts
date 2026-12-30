import { breadcrumbs, nairobi, pageHead, schemaScript, siteOrigin, studioId, studioSchema } from "./seo";
import { serviceEditorial } from "./service-editorial";
import { serviceFaqs } from "./service-faqs";
import { departments, type DepartmentKey } from "./departments";
import { referenceImages } from "./reference-images";
import { shareImages } from "./share-images";
import documents from "@/assets/catalog-documents.jpg";
import stationery from "@/assets/catalog-stationery.jpg";
import marketing from "@/assets/catalog-marketing.jpg";
import accessories from "@/assets/catalog-accessories.jpg";

const entries = {
  design: [
    ["logo-design", "Logo Design", "A distinctive mark shaped around your business, audience and personality.", "Brand name and audience", "Logo concepts and refinement", "Final file formats agreed in your quote"],
    ["brand-identity", "Brand Identity", "A connected visual language for every place your brand appears.", "Visual direction", "Typography and colour system", "Brand guidelines and applications"],
    ["flyers-and-posters", "Flyers and Posters", "Clear promotional artwork that makes your message the focal point.", "Layout and typography", "Print dimensions and digital versions", "Print-ready artwork"],
    ["business-cards", "Business Cards", "Considered card artwork that makes a memorable introduction.", "Front and reverse layouts", "Contact details and brand styling", "Print-ready file preparation"],
    ["wedding-invitations", "Wedding Invitations", "Invitation artwork that reflects your occasion and personal style.", "Event details and layout", "Invitation style and dimensions", "Digital or print-ready delivery"],
    ["menus", "Menus", "Easy-to-read menus with thoughtful hierarchy and a character of their own.", "Menu organisation", "Typography and item layout", "Single-page or multi-page formats"],
    ["company-profiles", "Company Profiles", "Tell your business story through a structured, professional company profile.", "Content organisation", "Editorial page layout", "Digital PDF and print preparation"],
    ["social-media-graphics", "Social Media Graphics", "Branded social visuals that keep your feed consistent and your message clear.", "Platform-specific dimensions", "Campaign or post design", "Reusable visual direction"],
    ["website-design-development", "Website Design & Development", "Responsive websites designed and built around your business, audience and goals.", "Website structure and visual direction", "Responsive pages and enquiry pathways", "Launch-ready website handover"],
    ["roll-up-banners", "Roll-up Banners", "Large-format banner artwork with a clear message from a distance.", "Large-format layout", "Brand and contact information", "Printer-specific artwork preparation"],
    ["book-publishing", "Book Publishing & Production", "Coordinated publishing support for authors, from manuscript assessment and editorial preparation to cover design, eBook formatting, ISBN assistance, printing and launch materials.", "Manuscript assessment and editorial coordination", "Cover design, typesetting and digital preparation", "ISBN assistance, print production and author marketing"],
  ],
  printing: [
    ["book-printing-and-binding", "Book Printing & Binding", "Custom book printing and binding for novels, workbooks, manuals, reports and self-published titles.", "Book size, page count and paper", "Interior printing and cover finish", "Binding method, quantity and delivery"],
    ["training-manuals", "Training Manuals", "Branded training manuals, workbooks and facilitator guides for corporate, NGO, school and workshop programmes.", "Training content, size and page extent", "Branding, paper and binding", "Copies, proofing and delivery"],
    ["church-hymn-books-printing", "Church Hymn Books", "Custom hymnals and church songbooks with your congregation name, song sequence and durable binding.", "Song order, size and page count", "Church-branded cover and binding", "Congregation quantity and delivery"],
    ["coffee-table-books", "Coffee-Table Books", "Premium image-led books for photography, art, architecture, hospitality, heritage and corporate storytelling.", "Large-format size and page extent", "Full-colour image reproduction and premium stock", "Hardcover finish, proofing and delivery"],
    ["roll-up-banner-printing", "Roll-Up Banner Printing", "Make your brand stand out with professional roll-up banner printing for business promotions, corporate events, exhibitions and trade shows, product launches and marketing campaigns.", "Business promotions and marketing campaigns", "Corporate events, exhibitions and trade shows", "Product launches and branded displays"],
    ["bulk-photocopy-and-printing", "Bulk photocopy and printing", "Bulk printing from digital files and photocopying from paper originals for tender packs, procurement documents, office records, reports, manuals and institutional paperwork in Ngara, Nairobi.", "Digital files for bulk printing or paper originals for photocopying", "Choose black & white or colour, single- or double-sided output", "Confirm page counts, number of sets, paper, binding and finishing before production"],
    ["business-card-printing", "Business Card Printing", "Turn your business card artwork into polished physical stationery.", "Quantity and card dimensions", "Paper stock selection", "Single or double-sided printing"],
    ["flyer-printing", "Flyer Printing", "Printed flyers for promotions, events and everyday business communication.", "A5, A4 or custom dimensions", "Paper type and quantity", "Single or double-sided artwork"],
    ["poster-printing", "Poster Printing", "Bring announcements and campaign visuals to life in print.", "Poster dimensions", "Colour or monochrome", "Paper and production requirements"],
    ["colour-printing", "Colour Printing", "Colour printing for artwork, presentations and documents.", "Page size and quantity", "Artwork or document files", "Paper type and finishing"],
    ["document-printing", "Document Printing", "Readable, neatly prepared prints for reports, assignments and documents.", "Page count and copies", "A4, A3 or custom size", "Colour, monochrome and finishing"],
    ["wedding-card-printing", "Wedding Card Printing", "Printed invitation cards for your wedding and related celebrations.", "Invitation dimensions", "Paper selection", "Quantity and finishing preferences"],
    ["lamination", "A3 and A4 Lamination", "Protect documents and printed pieces with A3 or A4 lamination.", "A3 or A4 size", "Number of pieces", "Collection or delivery preference"],
    ["custom-printing", "Custom Printing", "A printing request shaped around your own format and requirements.", "Product and dimensions", "Material and quantity", "Artwork and finishing requirements"],
    ["print-bundles-and-packages", "Ready-Made Print Solutions & Business Bundles", "Curated Nairobi business print packages: Startup Identity & Launch Pack (KSh 14,500), Event & Expo Kit (KSh 11,800), and Corporate Stationery Refill (quoted). Compare inclusions and request a tailored bundle.", "Startup Identity & Launch Pack — logo, 200 matte business cards, digital letterhead and rubber stamp", "Event & Expo Kit — roll-up banner, 150 A5 flyers and 50 lanyard badges", "Corporate Stationery Refill — invoice/receipt books, 200 letterheads and 200 presentation folders"],
  ],
  motion: [
    ["reels-editing", "Reels Editing", "Short vertical edits built around your story and the pace of Instagram.", "Vertical composition", "Cuts, captions and audio", "Target duration and export"],
    ["tiktok-video-editing", "TikTok Video Editing", "Platform-focused edits that turn raw footage into a clear short-form story.", "Vertical framing", "Pacing, text and sound", "Platform-ready export"],
    ["youtube-editing", "YouTube Video Editing", "Structured, engaging edits for longer stories and YouTube channels.", "Footage selection and sequencing", "Titles, audio and B-roll", "Widescreen or Shorts delivery"],
    ["promotional-videos", "Promotional Videos", "Promotional edits that introduce your brand, product or occasion.", "Message and story structure", "Brand titles and graphics", "Platform and duration requirements"],
    ["b-roll-editing", "B-roll Editing", "Supporting footage sequenced to give your story depth and visual rhythm.", "Footage selection", "Timing and transitions", "Picture and audio adjustments"],
    ["video-advertisements", "Video Advertisements", "Focused video edits for a clear promotional message and call to action.", "Campaign brief and audience", "Titles, pacing and sound", "Placement-specific formats"],
    ["short-form-content-editing", "Short-form Content Editing", "Compact edits for quick stories across social platforms.", "Short-form sequencing", "Captions and aspect ratios", "Platform-specific versions"],
  ],
} as const;

const additionalPrintServices = [
  ["bulk-printing", "Bulk Printing", "High-volume printing for notes, reports, assignments and office documents.", documents],
  ["bulk-photocopying", "Bulk Photocopying", "Bring your original physical documents to our Ngara shop. We inspect and photocopy them on site.", documents],
  ["photocopying", "Photocopying", "Clear copies of your documents in single or multiple runs.", documents],
  ["a3-printing", "A3 Printing", "Larger prints for drawings, charts, notices and posters.", documents],
  ["photo-printing", "Photo Printing", "Printed photographs for portraits, events and family memories.", documents],
  ["envelopes", "Envelopes", "Branded envelope printing with your business identity and contact details.", stationery],
  ["certificates", "Certificates", "Certificate printing for schools, workshops, events and awards.", stationery],
  ["letterheads", "Letterheads", "Business stationery printed with your logo and company details.", stationery],
  ["brochures", "Brochures", "Printed folded brochures for your business, event or offer.", marketing],
  ["campaign-printing", "Election & Campaign Printing", "Posters, flyers, stickers and printed materials for campaign teams.", marketing],
  ["corporate-branding", "Corporate Printing & Branding", "Coordinated printed materials for a consistent business presence.", marketing],
  ["stickers-labels", "Stickers & Product Labels", "Custom stickers and product or bottle labels in your chosen shape and size.", marketing],
  ["phone-accessories", "Phone Accessories", "Enquire about chargers, earbuds, cases, screen protectors, cables and Oraimo accessories. Models, availability and prices are confirmed before ordering.", accessories],
] as const;
export const serviceCatalog: { department: DepartmentKey; slug: string; name: string; description: string; features: readonly string[]; image: string }[] = [...(Object.keys(entries) as DepartmentKey[]).flatMap(department =>
  entries[department].map(([slug, name, description, ...features]) => ({ department, slug, name, description, features, image: departments[department].image })),
), ...additionalPrintServices.map(([slug, name, description, image]) => ({ department: "printing" as const, slug, name, description, image, features: slug === "phone-accessories" ? ["Accessory type and phone model", "Quantity and availability", "Collection or delivery quote"] : ["Product, quantity and dimensions", "Material and finishing preferences", "Artwork and fulfilment requirements"] }))].map(service => ({ ...service, image: referenceImages[service.slug]?.image ?? service.image }));
export type StudioService = typeof serviceCatalog[number];

/** Structured data for the services directory and each department landing page. */
export function serviceCollectionSchema(department?: DepartmentKey) {
  const services = serviceCatalog.filter(service => !department || service.department === department);
  const path = department ? `/services/${department}` : "/services";
  const name = department ? departments[department].name : "Design, Printing & Video Services";
  const description = department
    ? departments[department].intro
    : "Browse graphic design, professional printing, photocopying and video editing services from MUCHERA ORIGIN in Nairobi, Kenya.";
  return {
    "@type": "CollectionPage",
    "@id": `${siteOrigin}${path}#webpage`,
    name,
    description,
    url: `${siteOrigin}${path}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: services.map((service, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Thing",
          name: service.name,
          url: `${siteOrigin}/services/${service.department}/${service.slug}`,
        },
      })),
    },
  };
}
export function findService(department: DepartmentKey, slug: string) {
  return serviceCatalog.find(service => service.department === department && service.slug === slug);
}
export function serviceHead(service: StudioService | undefined): ReturnType<typeof pageHead> & { scripts?: ReturnType<typeof schemaScript> } {
  if (!service) return { meta: [{ title: "Service unavailable — MUCHERA ORIGIN" }, { name: "robots", content: "noindex" }], links: [] };
  const departmentPath = `/services/${service.department}`;
  const path = `${departmentPath}/${service.slug}`;
  const editorial = serviceEditorial[service.slug];
  const topic = editorial?.[0] ?? service.name;
  const market = editorial?.[1] ?? (service.department === "printing" ? "Ngara, Nairobi" : "Nairobi");
  const description = editorial?.[2] ?? `${service.name} from MUCHERA ORIGIN in ${market}. ${service.description} Share your requirements, quantity and preferred specifications for a clear quotation before work begins.`;
  const url = `${siteOrigin}${path}`;
  const trail = breadcrumbs({ name: "Services", path: "/services" }, { name: departments[service.department].name, path: departmentPath }, { name: topic, path });
  const schema = {
    "@type": "Service",
    "@id": `${url}#service`,
    name: topic,
    serviceType: topic,
    description,
    url,
    provider: { "@id": studioId },
    areaServed: market === "Kenya" ? { "@type": "Country", name: "Kenya" } : nairobi,
  };
  const faqSchema = {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: serviceFaqs(service).map(faq => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
  return {
    ...pageHead(path, `${topic} in ${market} | MUCHERA ORIGIN`, description, "website", shareImages[service.slug]),
    scripts: service.slug === "phone-accessories" ? schemaScript(studioSchema, trail) : schemaScript(studioSchema, trail, schema, faqSchema),
  };
}
