import { createFileRoute } from "@tanstack/react-router";
import { PageStub } from "@/components/site/PageStub";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — MUCHERA ORIGIN" },
      { name: "description", content: "Graphic design, professional printing and video production by MUCHERA ORIGIN." },
      { property: "og:title", content: "Services — MUCHERA ORIGIN" },
      { property: "og:description", content: "Graphic design, professional printing and video production by MUCHERA ORIGIN." },
    ],
  }),
  component: () => <PageStub label="Services" title="Design. Print. Motion." text="Three studios under one roof. Full service details arrive in the next phase." />,
});
