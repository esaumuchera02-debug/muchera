import { createFileRoute } from "@tanstack/react-router";
import { PageStub } from "@/components/site/PageStub";

export const Route = createFileRoute("/work")({
  head: () => ({
    meta: [
      { title: "Our Work — MUCHERA ORIGIN" },
      { name: "description", content: "Portfolio of brand, print and motion projects by MUCHERA ORIGIN." },
      { property: "og:title", content: "Our Work — MUCHERA ORIGIN" },
      { property: "og:description", content: "Portfolio of brand, print and motion projects by MUCHERA ORIGIN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PageStub label="Our Work" title="Selected work." text="A curated portfolio of identities, print and motion. The full case studies arrive soon." />,
});
