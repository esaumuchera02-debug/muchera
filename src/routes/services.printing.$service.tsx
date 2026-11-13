import { createFileRoute, notFound } from "@tanstack/react-router";
import { findService, serviceHead } from "@/lib/service-catalog";
import { ServicePage } from "@/components/site/ServicePage";
export const Route = createFileRoute("/services/printing/$service")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    const service = findService("printing", params.service);
    if (!service) throw notFound();
    return { service };
  },
  head: ({ params, loaderData }) => serviceHead(loaderData?.service, `/services/printing/${params.service}`),
  component: ServiceRoute,
  errorComponent: () => <div className="container-x section-y">This service couldn't be loaded. Please try again.</div>,
  notFoundComponent: () => <div className="container-x section-y"><h1 className="font-display text-4xl">Service not found.</h1><p className="mt-6 text-muted-foreground">Please choose a service from the department page.</p></div>,
});
function ServiceRoute() { return <ServicePage service={Route.useLoaderData().service} />; }
