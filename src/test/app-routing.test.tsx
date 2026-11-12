import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { serviceCatalog } from "@/lib/service-catalog";
import { portfolioProjects } from "@/lib/portfolio";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches the portfolio index", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/work").at(-1)?.routeId).toBe("/work/");
  });
  it.each(portfolioProjects)("matches project $title", project => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(`/work/${project.slug}`).at(-1)?.routeId).toBe("/work/$project");
  });
  it.each(["/services/design", "/services/printing", "/services/motion"])("matches dedicated department %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(`${path}/`);
  });
  it.each(serviceCatalog)("matches individual service $name", (service) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(`/services/${service.department}/${service.slug}`).at(-1)?.routeId).toBe(`/services/${service.department}/$service`);
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
