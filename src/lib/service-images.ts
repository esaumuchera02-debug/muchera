import bulk from "@/assets/services/bulk-photocopy-and-printing.webp.asset.json";
import posters from "@/assets/services/poster-printing.webp.asset.json";
import colour from "@/assets/services/colour-printing.webp.asset.json";
import wedding from "@/assets/services/wedding-card-printing.webp.asset.json";
import custom from "@/assets/services/custom-printing.webp.asset.json";

// Each Design and Motion service has its own photograph; no card reuses another card's image.
const logo = "https://images.unsplash.com/photo-1523726491678-bf852e717f6a?auto=format&fit=crop&w=1400&q=82";
const identity = "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1400&q=82";
const flyers = "https://dv12lc9eedkje.cloudfront.net/fastprint/images/product/Flyer_Semi_Gloss_S_03084821202603.jpg";
const businessCards = "https://designercandies.net/wp-content/uploads/2022/10/premium-business-card-clean-mockup-photoshop.jpg";
const invitations = "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=82";
const menus = "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=82";
const profiles = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=82";
const social = "https://images.unsplash.com/photo-1626785774625-ddcddc3445e9?auto=format&fit=crop&w=1400&q=82";
const banners = "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=82";

const reels = "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=82";
const tiktok = "https://images.unsplash.com/photo-1795786492097-ba6a362af3b3?auto=format&fit=crop&w=1400&q=82";
const youtube = "https://images.unsplash.com/photo-1744686912094-5a25e7c329b6?auto=format&fit=crop&w=1400&q=82";
const promo = "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1400&q=82";
const broll = "https://images.unsplash.com/photo-1758553173287-513ad13280b6?auto=format&fit=crop&w=1400&q=82";
const ads = "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=82";
const shortform = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1400&q=82";

export const serviceImages: Record<string, { image: string; alt: string }> = {
  "logo-design": { image: logo, alt: "Graphic design tools and sketching workspace for logo development" },
  "brand-identity": { image: identity, alt: "Brand identity artwork and visual design elements" },
  "flyers-and-posters": { image: flyers, alt: "A neatly stacked set of professionally designed promotional flyers with bold print layouts" },
  "business-cards": { image: businessCards, alt: "A collection of professionally designed business cards arranged as a stationery mockup" },
  "wedding-invitations": { image: invitations, alt: "Elegant wedding reception styling for invitation design inspiration" },
  "menus": { image: menus, alt: "Restaurant dining presentation representing professionally designed menus" },
  "company-profiles": { image: profiles, alt: "Modern corporate architecture representing professional company profile design" },
  "social-media-graphics": { image: social, alt: "Digital design artwork displayed on a creative workstation" },
  "roll-up-banner-printing": { image: banners, alt: "Digital creative workspace for preparing large-format banner artwork" },
  "roll-up-banners": { image: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=82", alt: "Professional event and exhibition space for roll-up banner design" },
  "website-design-development": { image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=82", alt: "Website analytics and responsive design displayed on a desktop screen" },
  "reels-editing": { image: reels, alt: "Video editing workstation with a multitrack editing timeline" },
  "tiktok-video-editing": { image: tiktok, alt: "Creator recording short-form video content on a smartphone" },
  "youtube-editing": { image: youtube, alt: "Video editor working at a professional post-production workstation" },
  "promotional-videos": { image: promo, alt: "Video production setup with camera and studio lighting" },
  "b-roll-editing": { image: broll, alt: "Professional camera and production equipment in a video studio" },
  "video-advertisements": { image: ads, alt: "Camera equipment used for filming a commercial video" },
  "short-form-content-editing": { image: shortform, alt: "Professional camera equipment for creating short-form video" },
  "ugc-video-content": { image: "https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=1400&q=82", alt: "Creator recording social-first video content for a product brand" },
  "bulk-photocopy-and-printing": { image: bulk.url, alt: "Stacks of printed reports and copies beside a production printer" },
  "poster-printing": { image: posters.url, alt: "Colourful event posters emerging from a large-format printer" },
  "colour-printing": { image: colour.url, alt: "Vivid colour prints, photographs and colour swatches" },
  "wedding-card-printing": { image: wedding.url, alt: "Stack of wedding cards printed on textured paper" },
  "custom-printing": { image: custom.url, alt: "Custom printed T-shirt, mug, tote bag and product packaging" },
};


/** Build responsive candidates only for Unsplash URLs, whose width transform is supported. */
export function responsiveServiceImage(src: string) {
  if (!src.startsWith("https://images.unsplash.com/")) return undefined;
  const candidate = (width: number) => {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", width <= 480 ? "70" : width <= 768 ? "76" : "82");
    url.searchParams.set("auto", "format");
    return url.toString();
  };
  return {
    srcSet: [480, 768, 1200, 1600].map(width => `${candidate(width)} ${width}w`).join(", "),
    sizes: "(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 600px",
  };
}
