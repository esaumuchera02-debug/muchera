import bulk from "@/assets/services/bulk-photocopy-and-printing.webp.asset.json";
import posters from "@/assets/services/poster-printing.webp.asset.json";
import colour from "@/assets/services/colour-printing.webp.asset.json";
import wedding from "@/assets/services/wedding-card-printing.webp.asset.json";
import custom from "@/assets/services/custom-printing.webp.asset.json";

// Each Design and Motion service has its own photograph; no card reuses another card's image.
const logo = "https://images.unsplash.com/photo-1523726491678-bf852e717f6a?auto=format&fit=crop&w=1400&q=82";
const identity = "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1400&q=82";
const flyers = "https://images.unsplash.com/photo-1716471330463-f475b00f0506?auto=format&fit=crop&w=1400&q=82";
const businessCards = "https://images.unsplash.com/photo-1710855492709-aa06902e181c?auto=format&fit=crop&w=1400&q=82";
const invitations = "https://images.unsplash.com/photo-1545235617-9465d2a55698?auto=format&fit=crop&w=1400&q=82";
const menus = "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=82";
const profiles = "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1400&q=82";
const social = "https://images.unsplash.com/photo-1626785774625-ddcddc3445e9?auto=format&fit=crop&w=1400&q=82";
const banners = "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1400&q=82";

const reels = "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=82";
const tiktok = "https://images.unsplash.com/photo-1795786492097-ba6a362af3b3?auto=format&fit=crop&w=1400&q=82";
const youtube = "https://images.unsplash.com/photo-1744686912094-5a25e7c329b6?auto=format&fit=crop&w=1400&q=82";
const promo = "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1400&q=82";
const broll = "https://images.unsplash.com/photo-1758553173287-513ad13280b6?auto=format&fit=crop&w=1400&q=82";
const ads = "https://images.unsplash.com/photo-1504274066651-8d31a536b11a?auto=format&fit=crop&w=1400&q=82";
const shortform = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1400&q=82";

export const serviceImages: Record<string, { image: string; alt: string }> = {
  "logo-design": { image: logo, alt: "Graphic design tools and sketching workspace for logo development" },
  "brand-identity": { image: identity, alt: "Brand identity artwork and visual design elements" },
  "flyers-and-posters": { image: flyers, alt: "Graphic design workspace with colour references and creative materials" },
  "business-cards": { image: businessCards, alt: "Designer workspace for preparing business card layouts" },
  "wedding-invitations": { image: invitations, alt: "Clean creative workspace for invitation and stationery design" },
  "menus": { image: menus, alt: "Modern studio workspace for editorial and menu layout design" },
  "company-profiles": { image: profiles, alt: "Laptop workspace for designing corporate documents and profiles" },
  "social-media-graphics": { image: social, alt: "Digital design artwork displayed on a creative workstation" },
  "roll-up-banner-printing": { image: banners, alt: "Digital creative workspace for preparing large-format banner artwork" },
  "roll-up-banners": { image: "https://images.unsplash.com/photo-1504274066651-8d31a536b11a?auto=format&fit=crop&w=1400&q=82", alt: "Camera and studio workspace for planning large-format promotional displays" },
  "reels-editing": { image: reels, alt: "Video editing workstation with a multitrack editing timeline" },
  "tiktok-video-editing": { image: tiktok, alt: "Creator recording short-form video content on a smartphone" },
  "youtube-editing": { image: youtube, alt: "Video editor working at a professional post-production workstation" },
  "promotional-videos": { image: promo, alt: "Video production setup with camera and studio lighting" },
  "b-roll-editing": { image: broll, alt: "Professional camera and production equipment in a video studio" },
  "video-advertisements": { image: ads, alt: "Camera equipment used for filming a commercial video" },
  "short-form-content-editing": { image: shortform, alt: "Professional camera equipment for creating short-form video" },
  "bulk-photocopy-and-printing": { image: bulk.url, alt: "Stacks of printed reports and copies beside a production printer" },
  "poster-printing": { image: posters.url, alt: "Colourful event posters emerging from a large-format printer" },
  "colour-printing": { image: colour.url, alt: "Vivid colour prints, photographs and colour swatches" },
  "wedding-card-printing": { image: wedding.url, alt: "Stack of wedding cards printed on textured paper" },
  "custom-printing": { image: custom.url, alt: "Custom printed T-shirt, mug, tote bag and product packaging" },
};
