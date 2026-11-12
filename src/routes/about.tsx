import { createFileRoute } from "@tanstack/react-router";
import { PageStub } from "@/components/site/PageStub";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — MUCHERA ORIGIN" },
      { name: "description", content: "About MUCHERA ORIGIN, an independent creative studio." },
      { property: "og:title", content: "About — MUCHERA ORIGIN" },
      { property: "og:description", content: "About MUCHERA ORIGIN, an independent creative studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <PageStub label="About" title="An independent studio." text="We turn ideas into visual experiences. Our full story is coming in the next phase." />,
});
