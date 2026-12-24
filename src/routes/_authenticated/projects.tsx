import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Bell, BriefcaseBusiness, ChevronDown, CircleHelp, FolderOpen, LogOut, Moon, Plus, Sun, UserRound } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { supabase } from "@/integrations/supabase/client";
import { ProjectsList } from "@/components/site/ProjectsList";
import { projectsQuery } from "@/lib/projects";

type PortalUser = { name: string; email: string };
export const Route = createFileRoute("/_authenticated/projects")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  component: ClientPortalLayout,
});

function ClientPortalLayout() {
  const [user, setUser] = useState<PortalUser>({ name: "", email: "" });
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const isProjectDetail = useRouterState({ select: state => state.location.pathname.startsWith("/projects/") && state.location.pathname !== "/projects/" });
  const currentUrl = useRouterState({ select: state => state.location.href });
  const activeTab = new URL(currentUrl, "https://muchera.co.ke").searchParams.get("tab") ?? "projects";
  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      const u = data.user;
      setUser({ name: String(u?.user_metadata?.["full_name"] ?? u?.user_metadata?.["name"] ?? "").trim(), email: u?.email ?? "" });
      setDark(document.documentElement.classList.contains("dark"));
    };
    void load();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setUser({ name: String(u?.user_metadata?.["full_name"] ?? u?.user_metadata?.["name"] ?? "").trim(), email: u?.email ?? "" });
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  function toggleTheme() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.add("portal-theme-transition");
    window.setTimeout(() => document.documentElement.classList.remove("portal-theme-transition"), 200);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("muchera-theme", next ? "dark" : "light");
    window.dispatchEvent(new CustomEvent("muchera-theme-change", { detail: next ? "dark" : "light" }));
    setDark(next);
  }
  const initials = user.name.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || user.email.slice(0, 1).toUpperCase() || "U";
  return <div className="client-portal min-h-screen bg-background text-foreground">
    <header className="client-portal-topbar sticky top-0 z-40 border-b border-line bg-background/90 backdrop-blur-xl">
      <div className="container-x flex min-h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-4"><Logo className="client-portal-logo" /><span className="hidden h-7 w-px bg-border sm:block" /><Link to="/" className="hidden items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"><ArrowLeft className="h-3.5 w-3.5" />Back to site</Link></div>
        <div className="flex items-center gap-2">
          <Link to="/projects" search={{ tab: "projects" }} aria-label="My projects" title="My projects" className="grid h-11 w-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Bell className="h-4 w-4" /></Link>
          <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="grid h-11 w-11 place-items-center rounded-full border border-line text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          <div className="relative">
            <button type="button" aria-expanded={menuOpen} aria-haspopup="menu" onClick={() => setMenuOpen(v => !v)} className="flex min-h-11 items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-xs font-bold text-[var(--admin-accent)]">{initials}</span><span className="hidden max-w-36 sm:block"><span className="block truncate text-xs font-semibold">{user.name || "Your account"}</span><span className="block max-w-36 truncate text-[10px] text-muted-foreground">{user.email}</span></span><ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" /></button>
            {menuOpen && <div role="menu" className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-line bg-card p-2 shadow-[var(--shadow-soft)]"><div className="border-b border-line px-3 py-3"><p className="text-sm font-semibold">{user.name || "Your account"}</p><p className="mt-1 break-all text-xs text-muted-foreground">{user.email}</p></div><button role="menuitem" type="button" onClick={() => void supabase.auth.signOut()} className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm text-foreground hover:bg-muted"><LogOut className="h-4 w-4" />Sign out</button></div>}
          </div>
        </div>
      </div>
      <div className="container-x pb-2 sm:hidden"><Link to="/" className="inline-flex min-h-9 items-center gap-2 text-xs font-medium text-muted-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to site</Link></div>
    </header>
    {isProjectDetail && <div aria-hidden="true" className="client-projects-underlay pointer-events-none opacity-45"><main className="container-x py-6"><ProjectsList /></main></div>}
    <div className="client-portal-content"><Outlet /></div>
    <nav aria-label="Client workspace navigation" className="client-portal-bottom-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl sm:hidden">
      <Link to="/projects" search={{ tab: "projects" }} aria-current={activeTab === "projects" ? "page" : undefined} className="client-bottom-link"><BriefcaseBusiness className="h-5 w-5" /><span>Projects</span></Link>
      <Link to="/projects" search={{ tab: "new" }} aria-current={activeTab === "new" ? "page" : undefined} className="client-bottom-link"><Plus className="h-5 w-5" /><span>New</span></Link>
      <Link to="/projects" search={{ tab: "files" }} aria-current={activeTab === "files" ? "page" : undefined} className="client-bottom-link"><FolderOpen className="h-5 w-5" /><span>Files</span></Link>
      <Link to="/projects" search={{ tab: "help" }} aria-current={activeTab === "help" ? "page" : undefined} className="client-bottom-link"><CircleHelp className="h-5 w-5" /><span>Help</span></Link>
      <button type="button" aria-current={menuOpen ? "page" : undefined} onClick={() => setMenuOpen(v => !v)} className="client-bottom-link"><UserRound className="h-5 w-5" /><span>Account</span></button>
    </nav>
  </div>;
}