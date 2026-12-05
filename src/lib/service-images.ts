import bulk from "@/assets/services/bulk-photocopy-and-printing.webp.asset.json";
import posters from "@/assets/services/poster-printing.webp.asset.json";
import colour from "@/assets/services/colour-printing.webp.asset.json";
import wedding from "@/assets/services/wedding-card-printing.webp.asset.json";
import custom from "@/assets/services/custom-printing.webp.asset.json";

// Real Unsplash photography for the Design and Motion service cards.
// Photos illustrate the creative process and equipment; they are not presented as client deliverables.
const designDesk = "https://images.unsplash.com/photo-1716471330463-f475b00f0506?auto=format&fit=crop&w=1400&q=82";
const designWorkspace = "https://images.unsplash.com/photo-1710855492709-aa06902e181c?auto=format&fit=crop&w=1400&q=82";
const designScreen = "https://images.unsplash.com/photo-1626785774625-ddcddc3445e9?auto=format&fit=crop&w=1400&q=82";
const motionEdit = "https://images.unsplash.com/photo-1744686912094-5a25e7c329b6?auto=format&fit=crop&w=1400&q=82";
const motionStudio = "https://images.unsplash.com/photo-1758553173287-513ad13280b6?auto=format&fit=crop&w=1400&q=82";
const motionTimeline = "https://images.unsplash.com/photo-1780642213026-cf15a7676c6b?auto=format&fit=crop&w=1400&q=82";
const motionCamera = "https://images.unsplash.com/photo-1781127445081-365608556671?auto=format&fit=crop&w=1400&q=82";
const shortVideo = "https://images.unsplash.com/photo-1795786492097-ba6a362af3b3?auto=format&fit=crop&w=1400&q=82";

export const serviceImages: Record<string, { image: string; alt: string }> = {
  "logo-design": { image: designDesk, alt: "Graphic design desk with colour swatches and logo design tools" },
  "brand-identity": { image: designWorkspace, alt: "Creative workspace with a laptop and tablet for visual design" },
  "flyers-and-posters": { image: designScreen, alt: "Digital design workspace with creative software on screen" },
  "business-cards": { image: designDesk, alt: "Colour swatches and design tools arranged on a graphic designer's desk" },
  "wedding-invitations": { image: designWorkspace, alt: "Laptop and tablet on a clean creative studio desk" },
  "menus": { image: designScreen, alt: "Digital creative workspace used to prepare print layouts" },
  "company-profiles": { image: designWorkspace, alt: "Creative workspace with laptop and tablet for document layout" },
  "social-media-graphics": { image: designScreen, alt: "Digital design workstation with creative software" },
  "roll-up-banner-printing": { image: designDesk, alt: "Graphic design tools and colour references on a desk" },
  "roll-up-banners": { image: designDesk, alt: "Graphic design workspace with colour references and stationery" },
  "reels-editing": { image: motionEdit, alt: "Video editor working at a professional post-production workstation" },
  "tiktok-video-editing": { image: shortVideo, alt: "Creator recording short-form video on a smartphone" },
  "youtube-editing": { image: motionTimeline, alt: "Video editing software timeline displayed on a monitor" },
  "promotional-videos": { image: motionCamera, alt: "Camera operator working with a professional cinema camera on set" },
  "b-roll-editing": { image: motionStudio, alt: "Professional camera and production equipment in a video studio" },
  "video-advertisements": { image: motionCamera, alt: "Professional camera setup for commercial video production" },
  "short-form-content-editing": { image: shortVideo, alt: "Smartphone video recording setup for social content" },
  "bulk-photocopy-and-printing": { image: bulk.url, alt: "Stacks of printed reports and copies beside a production printer" },
  "poster-printing": { image: posters.url, alt: "Colourful event posters emerging from a large-format printer" },
  "colour-printing": { image: colour.url, alt: "Vivid colour prints, photographs and colour swatches" },
  "wedding-card-printing": { image: wedding.url, alt: "Stack of wedding cards printed on textured paper" },
  "custom-printing": { image: custom.url, alt: "Custom printed T-shirt, mug, tote bag and product packaging" },
};
