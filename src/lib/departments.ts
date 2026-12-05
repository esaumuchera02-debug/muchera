const designHero = "https://images.unsplash.com/photo-1716471330463-f475b00f0506?auto=format&fit=crop&w=1800&q=85";
const designDetail = "https://images.unsplash.com/photo-1710855492709-aa06902e181c?auto=format&fit=crop&w=1400&q=82";
const designScreen = "https://images.unsplash.com/photo-1626785774625-ddcddc3445e9?auto=format&fit=crop&w=1400&q=82";
const motionHero = "https://images.unsplash.com/photo-1758553173287-513ad13280b6?auto=format&fit=crop&w=1800&q=85";
const motionDetail = "https://images.unsplash.com/photo-1744686912094-5a25e7c329b6?auto=format&fit=crop&w=1400&q=82";
const motionCamera = "https://images.unsplash.com/photo-1781127445081-365608556671?auto=format&fit=crop&w=1400&q=82";

export const departments = {
  design: {
    name: "Design Studio", number: "01", image: designHero, alt: "Graphic design workspace with colour swatches and creative tools",
    statement: "Ideas with an identity.",
    intro: "From the first sketch to the final artwork, we give your ideas a clear visual language. Thoughtful typography, considered layouts and consistent identities — made for the places your brand lives. Based in Ngara, Nairobi, Kenya.",
    serviceHeading: "Designed to be remembered.",
    categories: [
      { name: "Identity", items: ["Logo Design", "Brand Identity", "Business Cards"] },
      { name: "Print & editorial", items: ["Flyers and Posters", "Wedding Invitations", "Menus", "Company Profiles", "Roll-up Banners"] },
      { name: "Digital", items: ["Social Media Graphics", "Website Design & Development"] },
    ],
    examples: [{ title: "The design process", detail: "Studio photography · Creative workflow", image: designDetail }, { title: "From idea to screen", detail: "Studio photography · Digital design", image: designScreen }],
    capabilityHeading: "One identity. Every touchpoint.",
    capabilities: [{ title: "Visual direction", text: "A considered approach to typography, composition and the look of your brand." }, { title: "Consistent design", text: "Connected layouts across stationery, social content and promotional materials." }, { title: "Ready for delivery", text: "Artwork prepared for its intended use, with final formats agreed around your project." }],
    cta: "Give your idea a visual identity.", action: "Enquire about design",
  },
  printing: {
    name: "Print Studio", number: "02", image: "https://images.unsplash.com/photo-1716471330463-f475b00f0506?auto=format&fit=crop&w=1800&q=85", alt: "Colour swatches and design tools arranged on a desk",
    statement: "Made to hold. Made to last.",
    intro: "Printing and photocopying in Ngara, Nairobi for assignments, CVs, office reports, study notes and business stationery. Print from digital files or copy paper originals, with black-and-white, colour, single- and double-sided options. Compare prices below and contact Muchera on WhatsApp to confirm your order, turnaround and collection or delivery arrangements.",
    serviceHeading: "Printing & photocopying in Ngara.",
    categories: [
      { name: "Everyday printing", items: ["Bulk Printing", "Bulk Photocopying", "Photocopying", "Bulk photocopy and printing", "Colour Printing", "Document Printing", "A3 Printing", "Photo Printing"] },
      { name: "Business & occasions", items: ["Roll-Up Banner Printing", "Business Card Printing", "Flyer Printing", "Poster Printing", "Wedding Card Printing", "Envelopes", "Certificates", "Letterheads", "Brochures", "Election & Campaign Printing", "Corporate Printing & Branding"] },
      { name: "Finishing & custom", items: ["A3 and A4 Lamination", "Custom Printing", "Stickers & Product Labels", "Phone Accessories"] },
    ],
    examples: [{ title: "Editorial & paper", detail: "Print studio photography", image: designScreen }, { title: "Business stationery", detail: "Design studio photography", image: designDetail }],
    capabilityHeading: "The difference is in the detail.",
    capabilities: [{ title: "Artwork preparation", text: "We discuss size, layout and print readiness before production." }, { title: "Paper & finish", text: "Choose stock, colour or monochrome, and finishing options to suit your piece. Availability is confirmed with your quote." }, { title: "Lamination & quantities", text: "A3 and A4 lamination, single jobs and bulk orders. Share your quantity and deadline for an accurate quotation." }],
    cta: "Let's put your ideas on paper.", action: "Request a print quote",
  },
  motion: {
    name: "Motion Studio", number: "03", image: motionHero, alt: "Professional video production workspace with cameras, lenses and editing monitors",
    statement: "Stories that move people.",
    intro: "Turn your footage into a story worth watching. We shape the rhythm, polish the details and prepare edits for the screen — from a quick social reel to a longer YouTube story.",
    serviceHeading: "Every screen. Every story.",
    categories: [
      { name: "Social & short-form", items: ["Reels Editing", "TikTok Video Editing", "Short-form Content Editing"] },
      { name: "Long-form & storytelling", items: ["YouTube Video Editing", "B-roll Editing"] },
      { name: "Brand & promotion", items: ["Promotional Videos", "Video Advertisements"] },
    ],
    examples: [{ title: "Inside the edit", detail: "Studio photography · Post-production", image: motionDetail }, { title: "On set", detail: "Studio photography · Video production", image: motionCamera }],
    capabilityHeading: "More than a cut.",
    capabilities: [{ title: "Pacing & storytelling", text: "Footage selection, sequencing and B-roll that make each moment count." }, { title: "Picture & sound", text: "Colour adjustments, audio balancing, titles and motion graphics shaped around your brief." }, { title: "Platform-ready edits", text: "Vertical, square and widescreen deliverables, with captions and export formats agreed for your channel." }],
    cta: "Your footage. A better story.", action: "Enquire about an edit",
  },
} as const;

export type DepartmentKey = keyof typeof departments;
