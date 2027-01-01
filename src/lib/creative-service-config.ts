import type { StudioService } from "@/lib/service-catalog";

export type CreativeDeliverable = readonly [value: string, label: string];
export type CreativeServiceConfig = {
  scopeHeading: string;
  scopeLabel: string;
  scopePlaceholder: string;
  descriptionPlaceholder: string;
  deadlineLabel: string;
  linksLabel: string;
  linksPlaceholder: string;
  deliverables: readonly CreativeDeliverable[];
  durations: readonly string[];
  aspectRatios: readonly (readonly [value: string, label: string])[];
  styles: readonly string[];
};

const designDeliverables = [
  ["print_ready", "Print-ready artwork"],
  ["social_formats", "Digital / social formats"],
  ["editable_sources", "Editable source files"],
  ["brand_guidelines", "Brand guidelines"],
  ["mockups", "Presentation mockups"],
] as const;

const motionDurations = ["15–30s", "30–60s", "1–3 min", "5–10 min", "10+ min"] as const;
const motionRatios = [
  ["9:16", "Vertical · Reels / Shorts"],
  ["16:9", "Widescreen · YouTube"],
  ["1:1", "Square · Feed"],
  ["multiple", "Multiple formats"],
] as const;

const defaults: CreativeServiceConfig = {
  scopeHeading: "Your project brief",
  scopeLabel: "What are you creating?",
  scopePlaceholder: "Describe the design, audience and where it will be used.",
  descriptionPlaceholder: "Tell us what you need, who it is for and where it will appear.",
  deadlineLabel: "Target deadline *",
  linksLabel: "Reference, brand asset or project links (optional)",
  linksPlaceholder: "Paste a Figma, Drive, Dropbox or website link. One field is enough.",
  deliverables: designDeliverables,
  durations: motionDurations,
  aspectRatios: motionRatios,
  styles: ["Minimal & modern", "Bold & expressive", "Luxury / editorial", "Playful", "Match existing brand", "Help me choose"],
};

const wedding: CreativeServiceConfig = {
  ...defaults,
  scopeHeading: "Your invitation details",
  scopeLabel: "What is the occasion? *",
  scopePlaceholder: "e.g. Wedding, ruracio, engagement, anniversary or another celebration",
  descriptionPlaceholder: "Share the couple's names, event type, venue, invitation wording and the details guests need.",
  deadlineLabel: "Event date *",
  styles: ["Minimal & modern", "Bold & expressive", "Luxury / editorial", "Playful", "Match an existing invitation style", "Help me choose"],
  linksLabel: "Invitation inspiration and event links (optional)",
  linksPlaceholder: "Share invitation references, venue details or a link to event information.",
  deliverables: [
    ["print_ready", "Print-ready invitation"],
    ["social_formats", "Digital invitation"],
    ["matching_cards", "Matching RSVP cards"],
  ],
};

const reels: CreativeServiceConfig = {
  ...defaults,
  scopeHeading: "Your video requirements",
  scopeLabel: "What are we editing?",
  scopePlaceholder: "e.g. Instagram Reel, product teaser, event highlight or talking-head video",
  descriptionPlaceholder: "Describe the story, footage, captions, sound, graphics and intended audience.",
  deadlineLabel: "Target delivery date *",
  linksLabel: "Reference / raw footage links (optional)",
  linksPlaceholder: "Paste a Drive, Dropbox, WeTransfer or Frame.io link to footage, music or editing references.",
};

const website: CreativeServiceConfig = {
  ...defaults,
  scopeHeading: "Your website requirements",
  scopeLabel: "What kind of website are we building?",
  scopePlaceholder: "Business website, portfolio, landing page, online store or client portal",
  descriptionPlaceholder: "Describe your audience, goals, pages, key features and what success looks like.",
  deadlineLabel: "Target launch date *",
  linksLabel: "Existing website and reference links (optional)",
  linksPlaceholder: "Share your current website, competitor references, Figma files or content folder.",
  deliverables: [],
  styles: ["Clean & minimal", "Bold & expressive", "Editorial", "Match existing brand", "Help me choose"],
};

export function getCreativeServiceConfig(service: Pick<StudioService, "slug" | "department">): CreativeServiceConfig {
  if (service.slug === "wedding-invitations") return wedding;
  if (service.slug === "reels-editing") return reels;
  if (service.slug === "website-design-development") return website;
  return service.department === "motion"
    ? { ...defaults, scopeHeading: "Your video requirements", scopeLabel: "Video type *", descriptionPlaceholder: "Describe the edit, audience, pacing and finishing requirements.", deadlineLabel: "Target delivery date *", linksLabel: "Reference / raw footage links (optional)", linksPlaceholder: "Share a Drive, Dropbox, WeTransfer or Frame.io link." }
    : defaults;
}
