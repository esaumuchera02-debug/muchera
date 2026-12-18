import type { StudioService } from "./service-catalog";
import { serviceEditorial } from "./service-editorial";

export type ServiceFaq = { question: string; answer: string };

const mapsUrl = "https://maps.app.goo.gl/MT26hwy7cs2oDkgE9";

export function serviceFaqs(service: StudioService): ServiceFaq[] {
  const editorial = serviceEditorial[service.slug];
  const isAccessory = service.slug === "phone-accessories";
  const isPrint = service.department === "printing" && !isAccessory;
  const isCreative = service.department === "design" || service.department === "motion";
  const specific: ServiceFaq[] = editorial?.[4] && editorial?.[5]
    ? [{ question: editorial[4], answer: editorial[5] }]
    : [{ question: `What should I include when requesting ${service.name.toLowerCase()}?`, answer: `Share your requirements, quantity or deliverables, preferred dimensions or format, any reference files and your target date. MUCHERA ORIGIN will review the brief and confirm the scope and price before work begins.` }];

  const locationAnswer = isPrint
    ? `MUCHERA ORIGIN serves customers across Nairobi, Kenya. Our physical studio and collection point is in Ngara, Nairobi. Check the location and plan your visit using Google Maps: ${mapsUrl}. Delivery within Nairobi can also be arranged; the fee is confirmed before you order.`
    : `MUCHERA ORIGIN is based in Ngara, Nairobi, and works with clients across Nairobi and beyond. Design and video projects can be handled remotely, so you do not need to be near the studio. For an in-person discussion, contact us first to arrange a visit. Directions: ${mapsUrl}.`;

  if (isAccessory) return [
    { question: `Where can I get ${service.name.toLowerCase()} near me in Nairobi?`, answer: `MUCHERA ORIGIN is based in Ngara, Nairobi. Send your exact phone model and the accessory you need so we can confirm compatibility, availability and the current price before you visit. Collection can be arranged in Ngara; Nairobi delivery is confirmed when you enquire. Directions: ${mapsUrl}.` },
    { question: "Can I get phone accessories outside Ngara?", answer: "Yes. Enquire from anywhere in Nairobi using WhatsApp. Availability and compatibility are checked against your phone model first; collection in Ngara or arranged Nairobi delivery can then be discussed." },
    { question: "How do I check whether an accessory fits my phone?", answer: "Send the exact phone brand and model, plus the accessory type you need. For chargers and cables, include the connector type where possible. We confirm compatibility before you order." },
    { question: "Are phone accessories always in stock?", answer: "No. The catalogue is an enquiry listing, not a live stock feed. Ask us to confirm current availability and price before travelling or paying." },
    { question: "How do I get the current price?", answer: "Send the accessory name, phone model and quantity on WhatsApp. We confirm the current price and any collection or delivery charge before you order." },
  ];

  return [
    { question: `Where can I get ${service.name.toLowerCase()} near me in Nairobi?`, answer: locationAnswer },
    { question: `Do you serve customers outside Ngara?`, answer: `Yes. Nairobi is our service area, not just Ngara. Customers across Nairobi can request our services. Printing orders can be collected in Ngara or sent by arranged delivery; design and motion projects are coordinated digitally.` },
    ...specific,
    { question: isPrint ? "How quickly can my printing order be ready?" : "How long does this project take?",
      answer: isPrint
        ? "Available production options are shown during the order process: Standard (about 3 days), Express (about 2 days) and Rush (about 24 hours for eligible Nairobi orders). Availability depends on the service, quantity and artwork. We confirm the production schedule before payment or production."
        : "The timeline depends on the brief, volume of deliverables, supplied assets and revision scope. We confirm the schedule in your quotation before work begins." },
    { question: "How do I send my files or project brief?",
      answer: isPrint
        ? "Use the service order builder to select your specifications and upload supported artwork, or send your files through WhatsApp at +254 769 938 095. You can also bring files to the Ngara studio. Please wait for confirmation that files have been received and are usable."
        : "Send your brief and reference materials through the enquiry form or WhatsApp at +254 769 938 095. For large video or design files, share an accessible cloud link and include the service name in your message." },
    { question: "How do I get a price?",
      answer: isPrint
        ? "Where a starting price or live estimate is shown, it is based on the options selected. The final amount can depend on artwork, finishing, delivery and job requirements. We confirm the full price before production."
        : "Request a quote using the enquiry form or WhatsApp. Pricing depends on the project scope, deliverables, deadline and revisions. We confirm the quote before work starts." },
  ];
}
