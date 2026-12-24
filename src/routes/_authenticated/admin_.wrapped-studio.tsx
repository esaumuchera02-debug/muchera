import { createFileRoute } from "@tanstack/react-router";
import { WrappedStudio } from "@/components/site/WrappedStudio";

// @ts-expect-error TanStack route generation adds this new file route to the generated route map during the build.
export const Route = createFileRoute("/_authenticated/admin_/wrapped-studio")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Annual Wrapped Studio" }, { name: "robots", content: "noindex" }] }),
  component: WrappedStudio,
});
