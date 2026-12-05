import { breadcrumbs, pageHead, schemaScript, studioSchema } from "@/lib/seo";\nimport { serviceCollectionSchema } from "@/lib/service-catalog";
import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
import { shareImages } from "@/lib/share-images";
export const Route = createFileRoute("/services/motion/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/services/motion", "Video Editing Services in Nairobi | MUCHERA ORIGIN", "Get video editing for Reels, TikTok, YouTube, promotional videos and ads. Share your footage and request a quote from our Nairobi studio.", "website", shareImages["motion"]),
    scripts: schemaScript(studioSchema, serviceCollectionSchema("motion"), breadcrumbs({ name: "Services", path: "/services" }, { name: "Motion Studio", path: "/services/motion" })),
  }),
  component: () => <DepartmentPage department="motion" />,
});
