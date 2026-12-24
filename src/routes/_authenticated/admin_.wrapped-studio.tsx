import { createFileRoute } from "@tanstack/react-router";
import { WrappedStudio } from "@/components/site/WrappedStudio";

export const Route = createFileRoute("/_authenticated/admin_/wrapped-studio" as any)({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Annual Wrapped Studio" }, { name: "robots", content: "noindex" }] }),
  component: WrappedStudio,
});
