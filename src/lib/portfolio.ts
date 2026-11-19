import design from "@/assets/design-studio-color.webp";
import printing from "@/assets/print-studio-color.webp";
import motion from "@/assets/motion-studio-color.webp";
import composition from "@/assets/hero-composition-color.webp";

export const portfolioCategories = ["All Work", "Branding", "Graphic Design", "Print", "Motion"] as const;
export type PortfolioCategory = typeof portfolioCategories[number];
export type PortfolioProject = {
  slug: string;
  title: string;
  category: Exclude<PortfolioCategory, "All Work">;
  description: string;
  overview: string;
  image: string;
  alt: string;
  video?: string;
  gallery: { image: string; alt: string; caption: string }[];
  process: { title: string; description: string }[];
  deliverables: string[];
  placeholder: boolean;
};

export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "identity-stationery-concept", title: "Identity & stationery", category: "Branding",
    description: "A visual study in connected marks, colour and everyday brand materials.",
    overview: "An illustrative direction for a cohesive identity, exploring the relationship between a mark, colour palette and stationery. This is a concept placeholder, not a commissioned client project.",
    image: design, alt: "Illustrative identity sheet, teal pencil and burgundy stationery swatches", placeholder: true,
    gallery: [{ image: design, alt: "Identity concept with logo explorations and paper swatches", caption: "Identity direction · Concept image" }, { image: composition, alt: "Brochure and digital artwork illustrating a connected visual direction", caption: "Possible brand applications · Concept image" }],
    process: [{ title: "Define the direction", description: "A proposed identity starts with the audience, brand personality and intended applications." }, { title: "Explore the system", description: "Marks, colour, typography and layout are considered together rather than in isolation." }, { title: "Prepare the applications", description: "The selected direction would be adapted for agreed stationery and digital formats." }],
    deliverables: ["Logo file suite", "Colour and typography guide", "Stationery artwork", "Brand application examples"],
  },
  {
    slug: "editorial-layout-concept", title: "Editorial perspectives", category: "Graphic Design",
    description: "Typography, image and structure brought together across print and screen.",
    overview: "An illustrative editorial concept pairing a brochure layout with digital artwork. It explores visual hierarchy and a consistent direction across formats; no client commission or completed deliverables are claimed.",
    image: composition, alt: "Teal brochure, burgundy digital composition and camera lens on a grey surface", placeholder: true,
    gallery: [{ image: composition, alt: "Illustrative brochure and tablet artwork", caption: "Print and screen direction · Concept image" }, { image: design, alt: "Stationery and visual system study", caption: "Supporting visual language · Concept image" }],
    process: [{ title: "Organise the content", description: "A proposed layout begins with the message, audience and reading sequence." }, { title: "Build the hierarchy", description: "Type, imagery and whitespace give each piece a clear focal point." }, { title: "Adapt the artwork", description: "Layouts would be refined for the agreed print sizes and digital screens." }],
    deliverables: ["Editorial layout artwork", "Print-ready PDF", "Digital artwork exports"],
  },
  {
    slug: "colour-print-production-concept", title: "Colour in production", category: "Print",
    description: "A production study of ink, paper and the details that make a printed piece.",
    overview: "A concept image of full-colour press production, paired with an illustrative artwork direction. This placeholder presents a possible production story, not evidence of a completed print run or studio-owned equipment.",
    image: printing, alt: "Illustrative printing press with teal ink roller and colour artwork on paper", placeholder: true,
    gallery: [{ image: printing, alt: "Illustrative press producing teal and burgundy artwork", caption: "Production direction · Concept image" }, { image: composition, alt: "Brochure artwork illustrating a possible finished print format", caption: "Artwork direction · Concept image" }],
    process: [{ title: "Check the artwork", description: "A proposed print job starts with dimensions, file quality and production requirements." }, { title: "Choose the finish", description: "Paper, colour and finishing would be confirmed against the intended use and budget." }, { title: "Review the output", description: "The agreed print run would be checked before collection or delivery." }],
    deliverables: ["Agreed printed pieces", "Selected paper and finish", "Collection or delivery arrangement"],
  },
  {
    slug: "edit-room-motion-concept", title: "The edit room", category: "Motion",
    description: "A moving visual study of the space where picture, rhythm and sound meet.",
    overview: "An animated preview made from an illustrative studio image. It is a motion placeholder, not a client film or an example of footage edited for a real commission. A finished showreel can replace it in the portfolio later.",
    image: motion, alt: "Illustrative edit suite with coloured timeline, camera and warm studio lighting", video: "/media/edit-room-concept.mp4", placeholder: true,
    gallery: [{ image: motion, alt: "Illustrative video editing monitor and camera", caption: "Editing environment · Concept image" }, { image: composition, alt: "Illustrative digital composition on a tablet", caption: "Visual direction · Concept image" }],
    process: [{ title: "Shape the story", description: "A proposed edit begins with the intended audience, message and available footage." }, { title: "Find the rhythm", description: "Sequences, titles, audio and picture adjustments would be developed around the brief." }, { title: "Prepare the versions", description: "The finished edit would be exported for the agreed platforms and aspect ratios." }],
    deliverables: ["Master video export", "Agreed social platform versions", "Captions and titles where requested"],
  },
];

export function filterPortfolio(category: PortfolioCategory) {
  return portfolioProjects.filter(project => category === "All Work" || project.category === category);
}
export function findProject(slug: string) {
  return portfolioProjects.find(project => project.slug === slug);
}