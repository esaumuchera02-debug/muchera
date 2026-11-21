import image0 from "@/assets/reference-bulk-printing.jpg.asset.json";
import image1 from "@/assets/reference-bulk-photocopying.jpg.asset.json";
import image2 from "@/assets/reference-photocopying.jpg.asset.json";
import image3 from "@/assets/reference-documents.jpg.asset.json";
import image4 from "@/assets/reference-a3-printing.jpg.asset.json";
import image5 from "@/assets/reference-photo-printing.jpg.asset.json";
import image6 from "@/assets/reference-lamination.jpg.asset.json";
import image7 from "@/assets/reference-business-cards.png.asset.json";
import image8 from "@/assets/reference-envelopes.jpg.asset.json";
import image9 from "@/assets/reference-certificates.jpg.asset.json";
import image10 from "@/assets/reference-letterheads.jpg.asset.json";
import image11 from "@/assets/reference-flyers.jpg.asset.json";
import image12 from "@/assets/reference-brochures.jpg.asset.json";
import image13 from "@/assets/reference-campaign-printing.jpg.asset.json";
import image14 from "@/assets/reference-corporate-branding.jpg.asset.json";
import image15 from "@/assets/reference-stickers-labels.png.asset.json";
import image16 from "@/assets/reference-phone-accessories.jpg.asset.json";
import { serviceImages } from "./service-images";

export const referenceImages: Record<string, { image: string; alt: string }> = {
  "bulk-printing": { image: image0.url, alt: "Binders packed with bulk printed documents \u2014 Bulk Printing" },
  "bulk-photocopying": { image: image1.url, alt: "Man running a copy job on an office photocopier \u2014 Bulk Photocopying" },
  "photocopying": { image: image2.url, alt: "Document being placed on a photocopier \u2014 Photocopying" },
  "document-printing": { image: image3.url, alt: "Hands holding freshly printed document pages \u2014 Document Printing" },
  "a3-printing": { image: image4.url, alt: "Large-format production printer in a print room \u2014 A3 Printing" },
  "photo-printing": { image: image5.url, alt: "Hand holding a stack of printed photographs \u2014 Photo Printing" },
  "lamination": { image: image6.url, alt: "ID badges in clear plastic covers on lanyards \u2014 Lamination" },
  "business-card-printing": { image: image7.url, alt: "Two printed business cards being exchanged \u2014 Business Cards" },
  "envelopes": { image: image8.url, alt: "Neatly fanned paper envelopes \u2014 Envelopes" },
  "certificates": { image: image9.url, alt: "Stack of framed printed certificates \u2014 Certificates" },
  "letterheads": { image: image10.url, alt: "Printed company stationery on a clipboard \u2014 Letterheads" },
  "flyer-printing": { image: image11.url, alt: "Stacks of freshly printed leaflets \u2014 Posters & Flyers" },
  "brochures": { image: image12.url, alt: "Folded printed programme brochures \u2014 Brochures" },
  "campaign-printing": { image: image13.url, alt: "Megaphone raised at a campaign rally \u2014 Election & Campaign Printing" },
  "corporate-branding": { image: image14.url, alt: "Printed brand materials laid out on a desk \u2014 Corporate Printing & Branding" },
  "stickers-labels": { image: image15.url, alt: "Custom printed label on a water bottle \u2014 Stickers & Product Labels" },
  "phone-accessories": { image: image16.url, alt: "Phone accessories including chargers and earbuds \u2014 Phone Accessories" },
  ...serviceImages,
};
