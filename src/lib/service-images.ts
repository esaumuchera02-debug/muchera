import logo from "@/assets/services/logo-design.webp.asset.json";
import identity from "@/assets/services/brand-identity.webp.asset.json";
import flyers from "@/assets/services/flyers-and-posters.webp.asset.json";
import cards from "@/assets/services/business-cards-design.webp.asset.json";
import invitations from "@/assets/services/wedding-invitations.webp.asset.json";
import menus from "@/assets/services/menus.webp.asset.json";
import profiles from "@/assets/services/company-profiles.webp.asset.json";
import social from "@/assets/services/social-media-graphics.webp.asset.json";
import banners from "@/assets/services/roll-up-banners.webp.asset.json";
import reels from "@/assets/services/reels-editing.webp.asset.json";
import tiktok from "@/assets/services/tiktok-video-editing.webp.asset.json";
import youtube from "@/assets/services/youtube-editing.webp.asset.json";
import promo from "@/assets/services/promotional-videos.webp.asset.json";
import broll from "@/assets/services/b-roll-editing.webp.asset.json";
import ads from "@/assets/services/video-advertisements.webp.asset.json";
import shortform from "@/assets/services/short-form-content-editing.webp.asset.json";
import bulk from "@/assets/services/bulk-photocopy-and-printing.webp.asset.json";
import posters from "@/assets/services/poster-printing.webp.asset.json";
import colour from "@/assets/services/colour-printing.webp.asset.json";
import wedding from "@/assets/services/wedding-card-printing.webp.asset.json";
import custom from "@/assets/services/custom-printing.webp.asset.json";

// Illustrative service imagery, not photographs of commissioned client work.
export const serviceImages: Record<string, { image: string; alt: string }> = {
  "logo-design": { image: logo.url, alt: "Logo sketches and a finished mountain-inspired brand mark" },
  "brand-identity": { image: identity.url, alt: "Coordinated brand guidelines, stationery and packaging concept" },
  "flyers-and-posters": { image: flyers.url, alt: "Colourful promotional flyer and poster artwork" },
  "business-cards": { image: cards.url, alt: "Designer preparing business card layouts and print mockups" },
  "wedding-invitations": { image: invitations.url, alt: "Wedding invitation suite with envelopes and floral details" },
  "menus": { image: menus.url, alt: "Restaurant menu layout beside a meal and coffee" },
  "company-profiles": { image: profiles.url, alt: "Open company profile with editorial layouts and charts" },
  "social-media-graphics": { image: social.url, alt: "Branded social media posts presented alongside a phone feed" },
  "roll-up-banner-printing": { image: banners.url, alt: "Freestanding roll-up banner printing display concept" },
  "roll-up-banners": { image: banners.url, alt: "Two freestanding roll-up banner design concepts" },
  "reels-editing": { image: reels.url, alt: "Vertical video edit on a studio monitor beside a camera" },
  "tiktok-video-editing": { image: tiktok.url, alt: "Creator recording a vertical video with a phone and ring light" },
  "youtube-editing": { image: youtube.url, alt: "Widescreen video editing timeline on a dual-monitor workstation" },
  "promotional-videos": { image: promo.url, alt: "Camera operator filming a product in a lit studio" },
  "b-roll-editing": { image: broll.url, alt: "Cinematic Nairobi street footage at sunset" },
  "video-advertisements": { image: ads.url, alt: "Colourful video advertisement being edited and colour graded" },
  "short-form-content-editing": { image: shortform.url, alt: "Short vertical video sequences displayed on several phones" },
  "bulk-photocopy-and-printing": { image: bulk.url, alt: "Stacks of printed reports and copies beside a production printer" },
  "poster-printing": { image: posters.url, alt: "Colourful event posters emerging from a large-format printer" },
  "colour-printing": { image: colour.url, alt: "Vivid colour prints, photographs and colour swatches" },
  "wedding-card-printing": { image: wedding.url, alt: "Stack of wedding cards printed on textured paper" },
  "custom-printing": { image: custom.url, alt: "Custom printed T-shirt, mug, tote bag and product packaging" },
};