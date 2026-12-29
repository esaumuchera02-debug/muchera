import podcastCover from "@/assets/motion-studio-color.webp";
import personalCover from "@/assets/hero-composition-color.webp";
import clientCover from "@/assets/design-studio-color.webp";

export const portfolioCategories = ["All Work", "Client Work", "Personal Projects"] as const;
export type PortfolioCategory = typeof portfolioCategories[number];
export const portfolioServices = ["All Services", "Motion", "Design", "Print"] as const;
export type PortfolioService = typeof portfolioServices[number];
export type PortfolioProject = {
  slug: string;
  title: string;
  category: "Client Work" | "Personal Projects";
  serviceType: Exclude<PortfolioService, "All Services">;
  description: string;
  overview: string;
  image: string;
  alt: string;
  video?: string;
  upworkUrl?: string;
  period?: string;
  earnings?: string;
  rating?: number;
  review?: string;
  freelancerResponse?: string;
  gallery: { image: string; alt: string; caption: string }[];
  process: { title: string; description: string }[];
  deliverables: string[];
  placeholder: boolean;
};

export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "tiktok-podcast-recap-editing",
    title: "TikTok Podcast Recap Video Editing",
    category: "Client Work",
    serviceType: "Motion",
    description: "A podcast episode recap shaped into a concise, informative TikTok video with motion graphics and audience-first storytelling.",
    overview: "Edited and enhanced a TikTok recap video for a podcast episode. The brief called for motion graphics to illustrate key points, including maps with live routing animation and checklist pop-ups explaining how and when to build a tracking system. The edit also incorporated the podcast logo and an episode snapshot, with pacing and visual storytelling tailored to short-form viewing.",
    image: podcastCover,
    alt: "Muchera Origin video editing portfolio cover for a podcast recap project",
    upworkUrl: "https://www.upwork.com/freelancers/~01693ddf17d4f92d84?p=2042917643563487232",
    period: "Aug 13, 2025 – Aug 19, 2025",
    earnings: "$40 · Fixed price",
    rating: 5,
    review: "Esau made this experience very seamless. We agreed on everything really fast and got to work.\nThe video came out as i'd explained and the corrections and edits I needed were done on time.\nWhat I really liked is the fact that he was also advising on what would work for our target audience which was a big plus because it mean't he was creating with intention. I would definitely recommend!",
    gallery: [{ image: podcastCover, alt: "Podcast recap editing project cover", caption: "Podcast recap · Video editing and motion graphics" }],
    process: [
      { title: "Find the key moments", description: "Identify the useful ideas in the episode and shape them into a short, easy-to-follow recap." },
      { title: "Make the ideas visual", description: "Use motion graphics, animated maps, checklists and branded episode elements to support the story." },
      { title: "Edit for the platform", description: "Refine pacing and visual hierarchy for a vertical, TikTok-first viewing experience." },
    ],
    deliverables: ["TikTok recap video", "Motion graphics", "Podcast branding and episode snapshot", "Audience-focused visual storytelling"],
    placeholder: false,
  },
  {
    slug: "how-to-get-clients-on-upwork",
    title: "How to Get Clients on Upwork",
    category: "Personal Projects",
    serviceType: "Motion",
    description: "A self-initiated short-form video sharing practical advice about finding clients on Upwork.",
    overview: "A video created for my own social media platforms. It combines talking-head footage, animated graphics and text overlays to make the advice engaging and accessible. This is an independent personal project, not paid client work.",
    image: personalCover,
    alt: "Muchera Origin personal short-form video project cover",
    upworkUrl: "https://www.upwork.com/freelancers/~01693ddf17d4f92d84?p=1943703625160110080",
    gallery: [{ image: personalCover, alt: "Personal short-form video project cover", caption: "Personal content · Short-form video" }],
    process: [
      { title: "Build around one idea", description: "Shape the message into a focused piece of advice for a social audience." },
      { title: "Edit for attention", description: "Combine direct-to-camera footage, animated graphics and text overlays." },
      { title: "Prepare for social", description: "Use a vertical short-form structure suited to TikTok, Reels and YouTube Shorts." },
    ],
    deliverables: ["Short-form social video", "Video editing", "Animated graphics and text overlays"],
    placeholder: false,
  },
  {
    slug: "whey-protein-tiktok-reels-edit",
    title: "Engaging TikTok & Reels Edits",
    category: "Client Work",
    serviceType: "Motion",
    description: "A fast-paced short-form product explainer edited to communicate whey protein information clearly and keep viewers engaged.",
    overview: "Created a dynamic short-form video for a client, designed to capture attention quickly and highlight their services in an engaging way. This edit uses talking-head footage, sharp cuts, energetic transitions and well-timed visuals to keep the content moving while presenting whey protein information.",
    image: clientCover,
    alt: "Muchera Origin client short-form video editing project cover",
    upworkUrl: "https://www.upwork.com/freelancers/~01693ddf17d4f92d84?p=1958444777358798848",
    gallery: [{ image: clientCover, alt: "Short-form client video project cover", caption: "Client project · TikTok and Reels editing" }],
    process: [
      { title: "Lead with the message", description: "Keep the opening focused so viewers quickly understand the subject." },
      { title: "Maintain momentum", description: "Use sharp cuts, energetic transitions and timed visual emphasis." },
      { title: "Format for short-form", description: "Shape the edit for vertical social viewing on TikTok and Instagram Reels." },
    ],
    deliverables: ["TikTok video", "Instagram Reels edit", "Video editing and transitions"],
    placeholder: false,
  },
];

export const upworkReviews = [
  { title: "Video Editing", rating: 5, period: "Sep 28, 2024 – Oct 13, 2024", earnings: "$75.00 · Fixed price", quote: "Esau far exceeded my expectations. His skills, communication and patience were outstanding. Esau edited videos for us and completed the projects with very little direction once the initial request for the project details were provided. I will absolutelly continue to use Esau and highly recommend his services. Thank you Esau for a great experieince and looking forward to our continuiing relationship.", response: undefined, skills: ["Video Editing"] },
  { title: "TikTok Podcast Recap Video Editing", rating: 5, period: "Aug 13, 2025 – Aug 19, 2025", earnings: "$40 · Fixed price", quote: "Esau made this experience very seamless. We agreed on everything really fast and got to work.\nThe video came out as i'd explained and the corrections and edits I needed were done on time.\nWhat I really liked is the fact that he was also advising on what would work for our target audience which was a big plus because it mean't he was creating with intention. I would definitely recommend!", response: undefined, skills: ["Video Editing", "TikTok Video", "Motion Graphics", "Instagram Reels"] },
  { title: "Documentary Video Editor", rating: 4, period: "Nov 3, 2025 – Nov 13, 2025", quote: "Good Work but difficult to communicate with", response: "Thank you for the feedback , will make improvements for better future collaboration.", earnings: "$10 · Fixed price", skills: ["Documentary Video", "YouTube Video", "Video Editing"] },
  { title: "Actors Wanted for Short Videos! (No experience)", rating: 5, period: "Nov 19, 2025 – Nov 24, 2025", earnings: "$40 · Fixed price", quote: undefined, response: undefined, skills: ["Acting", "Spokesperson Video", "UGC", "Voice Acting", "On-Camera Presenting"] },
];

export function filterPortfolio(category: PortfolioCategory) {
  return portfolioProjects.filter(project => category === "All Work" || project.category === category);
}
export function findProject(slug: string) {
  return portfolioProjects.find(project => project.slug === slug);
}
