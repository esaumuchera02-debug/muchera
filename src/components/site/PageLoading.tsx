import { useRouterState } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";

type Layout = "page" | "catalogue" | "service" | "workspace";

export function ContentLoading({ label = "Loading content…", layout = "page", className = "" }: {
  label?: string; layout?: Layout; className?: string;
}) {
  return <section role="status" aria-label={label} aria-busy="true" className={`page-loading ${className}`}>
    <span className="sr-only">{label}</span>
    <div aria-hidden="true" className="space-y-6">
      <div className="space-y-3"><Skeleton className="h-3 w-28" /><Skeleton className="h-9 w-3/4 max-w-md sm:h-12" /><Skeleton className="h-4 w-5/6 max-w-lg" /></div>
      {layout === "service" ? <div className="grid gap-5 lg:grid-cols-[.38fr_.62fr]">
        <Skeleton className="aspect-[4/3] rounded-3xl" />
        <div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><div className="mb-7 grid grid-cols-3 gap-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-12" />)}</div><Skeleton className="mb-5 h-6 w-2/3" /><Skeleton className="mb-4 h-12" /><Skeleton className="h-36" /><Skeleton className="mt-6 h-11 w-32 rounded-full" /></div>
      </div> : <>
        {layout === "workspace" && <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-24 rounded-2xl sm:h-32" />)}</div>}
        <div className={`grid gap-4 ${layout === "catalogue" ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"}`}>
          {[0, 1, 2, 3].map(i => <div key={i} className="space-y-4 rounded-2xl border border-line bg-card p-5">
            <Skeleton className={layout === "catalogue" ? "aspect-[16/10] rounded-xl" : "h-8 w-12 rounded-lg"} /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" /><Skeleton className="h-9 w-28 rounded-full" />
          </div>)}
        </div>
      </>}
    </div>
  </section>;
}

export function PageLoading() {
  const path = useRouterState({ select: state => state.location.pathname });
  const workspace = path.startsWith("/projects") || path.startsWith("/admin");
  const layout: Layout = workspace ? "workspace" : /^\/services\/[^/]+\/[^/]+/.test(path) ? "service" : path.startsWith("/services") || path === "/work" ? "catalogue" : "page";
  return <ContentLoading label={workspace ? "Loading your workspace…" : "Loading page…"} layout={layout} className="container-x min-h-[65vh] py-8 sm:py-12" />;
}

export function NavigationLoading() {
  const loading = useRouterState({ select: state => state.isLoading });
  return loading ? <div role="status" aria-label="Loading page…" className="navigation-loading"><span className="sr-only">Loading page…</span><span aria-hidden="true" /></div> : null;
}