import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { clearAccountPresence, setAccountPresence, type AccountPresence } from "@/lib/account-presence";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { Snowflake, Truck } from "lucide-react";

import consentDefaults from "@/lib/consent-defaults.js?raw";
import { CookieConsentProvider } from "@/components/site/CookieConsent";
import appCss from "../styles.css?url";
import "../accessibility.css";
import { duration, ease } from "@/lib/motion/tokens";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteOnboardingTour } from "@/components/site/SiteOnboardingTour";
import { FloatingWhatsApp } from "@/components/site/FloatingWhatsApp";
const ChatAssistant = lazy(() => import("@/components/site/ChatAssistant").then((module) => ({ default: module.ChatAssistant })));

function DeferredChatAssistant() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let timer = 0;
    const schedule = () => { timer = window.setTimeout(() => setReady(true), 1500); };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("load", schedule); };
  }, []);
  return ready ? <Suspense fallback={null}><ChatAssistant /></Suspense> : null;
}
import { MobileBottomNav } from "@/components/site/MobileBottomNav";
import { ProjectLiveUpdates } from "@/components/site/ProjectLiveUpdates";
import { NotificationCenter } from "@/components/site/NotificationCenter";
import { PrintCartProvider } from "@/components/site/PrintCart";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import { installGlobalHaptics } from "@/lib/haptics";
import { NavigationLoading } from "@/components/site/PageLoading";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MUCHERA ORIGIN — Creativity Without Limits" },
      { name: "description", content: "Independent creative studio for graphic design, printing and motion." },
      { name: "author", content: "MUCHERA ORIGIN" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "MUCHERA ORIGIN" },
      { property: "og:title", content: "MUCHERA ORIGIN — Creativity Without Limits" },
      { property: "og:description", content: "Independent creative studio in Nairobi for graphic design, printing and video editing." },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      { children: consentDefaults },
      { children: 'try { const saved = localStorage.getItem("muchera-theme"); const dark = saved === "dark" || ((!saved || saved === "system") && window.matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.classList.toggle("dark", dark); } catch {}' },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Inter:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const isAdminRoute = useRouterState({ select: (state) => (state.location.pathname === "/admin" || state.location.pathname.startsWith("/admin/")) });
  const isClientPortalRoute = useRouterState({ select: (state) => state.location.pathname === "/projects" || state.location.pathname.startsWith("/projects/") });
  const isCheckoutRoute = useRouterState({ select: (state) => state.location.pathname === "/checkout" });
  const isHomeRoute = useRouterState({ select: (state) => state.location.pathname === "/" });
  const isServiceOrderRoute = useRouterState({ select: (state) => /^\/services\/(printing|design|motion)\/[^/]+$/.test(state.location.pathname) });
  const isStandaloneWorkspace = isAdminRoute || isClientPortalRoute;
  const nairobiDate = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
  const isChristmasSeason = nairobiDate >= "2026-12-22" && nairobiDate <= "2027-01-05";
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") {
        void queryClient.cancelQueries();
        queryClient.clear();
      } else {
        void queryClient.invalidateQueries();
      }
      void router.invalidate();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient, router]);

  // Account-wide presence: a signed-in account stays online across the site,
  // not only while its owner has Muchera Connect open.
  useEffect(() => {
    if (!isStandaloneWorkspace) return;
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let trackedUserId = "";
    let removal: Promise<unknown> = Promise.resolve();
    const clearPresence = () => {
      const previous = channel;
      channel = null;
      trackedUserId = "";
      clearAccountPresence();
      if (previous) removal = supabase.removeChannel(previous);
    };
    const connectPresence = async (user: { id: string } | null) => {
      if (!active) return;
      if (!user) { clearPresence(); return; }
      if (trackedUserId === user.id) return;
      clearPresence();
      // Claim the user before awaiting, so a second auth callback cannot set up
      // the same channel twice.
      trackedUserId = user.id;
      await removal;
      const { data: roleData } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (!active || trackedUserId !== user.id || channel) return;
      const next = supabase.channel("muchera-account-presence", {
        config: { presence: { key: user.id } },
      });
      channel = next;
      next.on("presence", { event: "sync" }, () => {
        if (channel !== next) return;
        const state = next.presenceState() as Record<string, Array<{ user_id?: string; studio?: boolean }>>;
        const members: AccountPresence = {};
        for (const member of Object.values(state).flat()) {
          if (member.user_id) members[member.user_id] = { user_id: member.user_id, studio: member.studio === true };
        }
        setAccountPresence(members);
      });
      next.subscribe(status => {
        if (status === "SUBSCRIBED" && active && channel === next) {
          void next.track({ user_id: user.id, studio: roleData === true, online_at: new Date().toISOString() });
        }
      });
    };
    void supabase.auth.getSession().then(({ data }) => connectPresence(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer Supabase calls until the auth callback releases its internal lock.
      queueMicrotask(() => { void connectPresence(session?.user ?? null); });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
      clearPresence();
    };
  }, [isStandaloneWorkspace]);

  // Site-wide touch feedback: vibration where supported, safe no-op elsewhere.
  useEffect(() => installGlobalHaptics(), []);
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: duration.standard, ease: ease.out }}>
    <QueryClientProvider client={queryClient}>
      <CookieConsentProvider>
      <PrintCartProvider>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <a href="#main-content" className="skip-to-content">Skip to main content</a>
      <NavigationLoading />
      {!isStandaloneWorkspace && <SiteHeader />}
      {!isStandaloneWorkspace && isChristmasSeason && (
        <div className="christmas-seasonal-layer">
          <div className="christmas-snowfall" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => (
              <span key={index} style={{ left: `${(index * 5.73) % 100}%`, animationDelay: `${index * -1.15}s` }}>❄</span>
            ))}
          </div>
          <aside className="christmas-seasonal-banner" aria-label="Christmas season greeting">
            <span className="christmas-banner-sparkle" aria-hidden="true">✦</span>
            <Snowflake className="christmas-banner-icon" aria-hidden="true" />
            <span><strong>Season’s greetings from Muchera Origin.</strong> <span className="hidden sm:inline">Make the season memorable with thoughtful prints and creative work.</span></span>
            <span className="christmas-banner-sparkle" aria-hidden="true">✦</span>
          </aside>
        </div>
      )}
      {!isStandaloneWorkspace && isHomeRoute && (
        <div role="note" className="flex h-9 items-center justify-center gap-2 overflow-hidden border-b border-line bg-paper-2/70 px-4 text-center text-[11px] font-medium text-muted-foreground sm:text-xs">
          <Truck className="h-3.5 w-3.5 shrink-0 text-service-accent" aria-hidden="true" />
          <span className="line-clamp-2">Free Nairobi delivery on print orders of KES 10,000 or more</span>
        </div>
      )}
      <main id="main-content" tabIndex={-1} className={isAdminRoute ? "admin-root-main" : isClientPortalRoute ? "client-portal-root-main" : undefined}>
        <Outlet />
        {isClientPortalRoute && (
          <aside aria-label="Workspace help" className="mx-auto mb-6 mt-4 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper-2/70 px-4 py-3 text-sm sm:px-5">
            <div><p className="font-semibold text-ink">Need a hand?</p><p className="mt-0.5 text-xs text-muted-foreground">Take a quick tour of projects, Muchera Connect, meetings, files and invoices.</p></div>
            <button type="button" onClick={() => window.dispatchEvent(new Event("muchera:open-tour"))} className="inline-flex shrink-0 items-center rounded-full border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:bg-muted">Take a tour</button>
          </aside>
        )}
      </main>
      {!isStandaloneWorkspace && <SiteFooter />}
      {!isStandaloneWorkspace && !isServiceOrderRoute && <FloatingWhatsApp />}
      {!isStandaloneWorkspace && <DeferredChatAssistant />}
      {!isStandaloneWorkspace && !isCheckoutRoute && !isServiceOrderRoute && <MobileBottomNav />}
      {isClientPortalRoute && <ProjectLiveUpdates />}
      {isStandaloneWorkspace && <NotificationCenter />}
      <SiteOnboardingTour />
      <Toaster />
      </PrintCartProvider>
      </CookieConsentProvider>
    </QueryClientProvider>
    </MotionConfig>
  );
}
