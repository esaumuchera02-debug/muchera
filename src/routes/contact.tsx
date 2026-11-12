import { createFileRoute } from "@tanstack/react-router";
import { PageStub } from "@/components/site/PageStub";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — MUCHERA ORIGIN" },
      { name: "description", content: "Start a project with MUCHERA ORIGIN." },
      { property: "og:title", content: "Contact — MUCHERA ORIGIN" },
      { property: "og:description", content: "Start a project with MUCHERA ORIGIN." },
    ],
  }),
  component: () => <PageStub label="Contact" title="Let's make it happen." text="Tell us about your idea. Our project enquiry form is coming soon — meanwhile email hello@mucheraorigin.com." />,
});
