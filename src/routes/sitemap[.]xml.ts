import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";
import { serviceCatalog } from "@/lib/service-catalog";
import { portfolioProjects } from "@/lib/portfolio";

const BASE_URL = "https://muchera.co.ke";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        const add = (routeId: string, to: string, params: Record<string, string>) => {
          if (!isSitemapRouteIncluded((router.routesById as unknown as Record<string, Parameters<typeof isSitemapRouteIncluded>[0]>)[routeId])) return;
          const location = router.buildLocation({ to, params, search: () => ({}), hash: "" } as never);
          const path = sitemapPathForLocation(router, location, routeId);
          if (path) entries.push({ path });
        };
        for (const s of serviceCatalog) add(`/services/${s.department}/$service`, `/services/${s.department}/$service`, { service: s.slug });
        for (const p of portfolioProjects) add("/work/$project", "/work/$project", { project: p.slug });
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
