import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/services/printing/")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/services" });
  },
  component: () => null,
});
