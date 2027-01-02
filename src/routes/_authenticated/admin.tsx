import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowUpRight, ShieldCheck, BriefcaseBusiness, CheckCircle2, Clock3, LayoutDashboard, LogOut, Mail, Moon, Search, Settings2, Sparkles, Sun, Printer, FileText, ListTodo, Banknote, MessageSquareText, MoreHorizontal, RotateCcw, PanelLeftClose, PanelLeftOpen, ReceiptText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StudioDashboard } from "@/components/site/StudioDashboard";
import { StudioProfileForm } from "@/components/site/StudioProfileForm";
import { AdminPrintOrders } from "@/components/site/AdminPrintOrders";
import { AdminCustomOffers } from "@/components/site/AdminCustomOffers";
import { AdminTasks } from "@/components/site/AdminTasks";
import { StudioToday } from "@/components/site/StudioToday";
import { AdminFinance } from "@/components/site/AdminFinance";
import { AdminPaymentReconciliation } from "@/components/site/AdminPaymentReconciliation";
import { AdminRefunds } from "@/components/site/AdminRefunds";
import { AdminProjectAnalytics } from "@/components/site/AdminProjectAnalytics";
import { AdminUnifiedInbox } from "@/components/site/AdminUnifiedInbox";
import { AdminPrivacyCentre } from "@/components/site/AdminPrivacyCentre";
import { AdminPortfolioManager } from "@/components/site/AdminPortfolioManager";
import { Logo } from "@/components/site/Logo";
import { ContentLoading } from "@/components/site/PageLoading";
import { useUnreadProjectMessageCount } from "@/lib/project-unread";
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut } from "@/components/ui/command";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    tab: ["overview", "projects", "enquiries", "print-orders", "custom-offers", "tasks", "finance", "payments", "refunds", "analytics", "messages", "support", "privacy", "portfolio", "settings"].includes(String(search["tab"])) ? String(search["tab"]) as AdminTab : "overview" as AdminTab,
  }),
  head: () => ({ meta: [
    { title: "Studio workspace — MUCHERA ORIGIN" },
    { name: "description", content: "Private studio workspace for MUCHERA ORIGIN." },
    { property: "og:title", content: "Studio workspace — MUCHERA ORIGIN" },
    { property: "og:description", content: "Private studio workspace for MUCHERA ORIGIN." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminPage,
});

type AdminTab = "overview" | "projects" | "enquiries" | "print-orders" | "custom-offers" | "tasks" | "finance" | "payments" | "refunds" | "analytics" | "messages" | "support" | "privacy" | "portfolio" | "settings";
const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness },
  { id: "enquiries", label: "Enquiries", icon: Mail },
  { id: "print-orders", label: "Print orders", icon: Printer },
  { id: "custom-offers", label: "Custom Offers", icon: FileText },
  { id: "tasks", label: "Tasks", icon: ListTodo },
  { id: "finance", label: "Finance", icon: Banknote },
  { id: "payments", label: "Payments", icon: ReceiptText },
  { id: "refunds", label: "Refunds & credit notes", icon: RotateCcw },
  { id: "analytics", label: "Analytics", icon: Activity },
  { id: "messages", label: "Muchera Connect", icon: MessageSquareText },
  { id: "support", label: "Support inbox", icon: MessageSquareText },
  { id: "privacy", label: "Privacy Centre", icon: ShieldCheck },
  { id: "portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { id: "settings", label: "Settings", icon: Settings2 },
];


function AnimatedCount({ value }: { value: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCount(value); return; }
    let frame = 0;
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / 650);
      setCount(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <>{count}</>;
}
function MiniSparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => `${index * 16.5},${24 - (value / max) * 20}`).join(" ");
  return <svg aria-hidden="true" viewBox="0 0 100 28" className="admin-sparkline"><polyline points={points} /><polyline className="spark-fill" points={`0,28 ${points} 99,28`} /></svg>;
}
function lastSevenCounts<T>(items: T[], dateOf: (item: T) => string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - (6 - index));
    return items.filter(item => { const date = new Date(dateOf(item)); date.setHours(0, 0, 0, 0); return date.getTime() === day.getTime(); }).length;
  });
}

function sevenDayDelta<T>(items: T[], dateOf: (item: T) => string) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const currentStart = new Date(today); currentStart.setDate(currentStart.getDate() - 6);
  const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - 7);
  const inRange = (item: T, start: Date, end: Date) => {
    const date = new Date(dateOf(item));
    return date >= start && date < end;
  };
  const current = items.filter(item => inRange(item, currentStart, new Date(today.getTime() + 86400000))).length;
  const previous = items.filter(item => inRange(item, previousStart, currentStart)).length;
  return current === 0 && previous === 0 ? null : current - previous;
}

function AdminPage() {
  const unreadConnectCount = useUnreadProjectMessageCount(true);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { tab } = Route.useSearch();
  const [filter, setFilter] = useState<string>("all");
  const [projectFilter, setProjectFilter] = useState<"all" | "active" | "submitted" | "reviewing" | "in_progress" | "client_review" | "delivered">("all");
  const [darkMode, setDarkMode] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));
  const [liveConnected, setLiveConnected] = useState(false);
  const [recentEnquiryIds, setRecentEnquiryIds] = useState<string[]>([]);
  const [recentProjectIds, setRecentProjectIds] = useState<string[]>([]);
  const [enquiryStatusEvents, setEnquiryStatusEvents] = useState<{ id: string; title: string; customer: string; status: string; date: string }[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);
  const [focusedEnquiryId, setFocusedEnquiryId] = useState<string | null>(null);
  const knownEnquiryIds = useRef<Set<string> | null>(null);
  const knownProjectUpdates = useRef<Map<string, string> | null>(null);
  const access = useQuery({ queryKey: ["is-admin"], queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return { isAdmin: false, email: undefined };
    const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    return { isAdmin: !!data, email: u.user?.email };
  } });
  const projectSummary = useQuery({ queryKey: ["projects", "studio-dashboard"], enabled: !!access.data?.isAdmin, queryFn: async () => {
    const { data, error } = await supabase.from("client_projects").select("id,title,description,service_slug,status,progress_note,delivery_files,payment_preference,payment_stage,contact_name,contact_email,created_at,updated_at").order("updated_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data;
  }, refetchInterval: 30000 });


  const list = useQuery({ queryKey: ["enquiries"], enabled: !!access.data?.isAdmin, queryFn: async () => {
    const { data, error } = await supabase.from("service_enquiries").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }, refetchInterval: 30000 });

  const quoteQueue = useQuery({ queryKey: ["studio-quote-queue"], enabled: !!access.data?.isAdmin, queryFn: async () => { const { data, error } = await supabase.from("project_quotes").select("id,project_id,status,sent_at").eq("status", "sent").order("sent_at", { ascending: true }).limit(200); if (error) throw error; return data ?? []; }, refetchInterval: 30000 });

  const enquiries = list.data ?? [];
  const lastSyncedAt = Math.max(list.dataUpdatedAt, projectSummary.dataUpdatedAt);
  const syncAge = lastSyncedAt ? `${Math.max(0, Math.floor((Date.now() - lastSyncedAt) / 1000))}s ago` : "syncing…";
  const newCount = enquiries.filter(r => r.status === "new").length;
  const activeCount = enquiries.filter(r => r.status === "in progress").length;
  const doneCount = enquiries.filter(r => r.status === "done").length;



  useEffect(() => {
    if (!access.data?.isAdmin) return;
    const channel = supabase.channel("studio-admin-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "service_enquiries" }, () => { void qc.invalidateQueries({ queryKey: ["enquiries"] }); })
      .on("postgres_changes", { event: "*", schema: "public", table: "client_projects" }, () => { void qc.invalidateQueries({ queryKey: ["projects", "studio-dashboard"] }); })
      .on("postgres_changes", { event: "*", schema: "public", table: "project_quotes" }, () => { void qc.invalidateQueries({ queryKey: ["studio-quote-queue"] }); })
      .subscribe(status => setLiveConnected(status === "SUBSCRIBED"));
    return () => { void supabase.removeChannel(channel); };
  }, [qc, access.data?.isAdmin]);
  useEffect(() => {
    if (!list.data) return;
    const current = new Set(list.data.map(row => row.id));
    if (knownEnquiryIds.current === null) { knownEnquiryIds.current = current; return; }
    const added = [...current].filter(id => !knownEnquiryIds.current?.has(id));
    knownEnquiryIds.current = current;
    if (added.length) {
      setRecentEnquiryIds(added);
      toast.success(added.length === 1 ? "A new enquiry has arrived." : `${added.length} new enquiries have arrived.`);
      window.setTimeout(() => setRecentEnquiryIds([]), 3000);
    }
  }, [list.data]);
  useEffect(() => {
    if (!projectSummary.data) return;
    const current = new Map(projectSummary.data.map(project => [project.id, project.updated_at]));
    if (knownProjectUpdates.current === null) { knownProjectUpdates.current = current; return; }
    const changedIds = [...current].filter(([id, updatedAt]) => !knownProjectUpdates.current?.has(id) || knownProjectUpdates.current.get(id) !== updatedAt).map(([id]) => id);
    knownProjectUpdates.current = current;
    if (changedIds.length) {
      setRecentProjectIds(changedIds);
      toast.info(changedIds.length === 1 ? "A project has a new update." : "Projects have new updates.");
      window.setTimeout(() => setRecentProjectIds([]), 3000);
    }
  }, [projectSummary.data]);
  useEffect(() => {
    document.title = newCount > 0 ? `(${newCount}) Studio | MUCHERA ORIGIN` : "Studio workspace — MUCHERA ORIGIN";
    return () => { document.title = "MUCHERA ORIGIN — Creativity Without Limits"; };
  }, [newCount]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = !!target?.closest("input, textarea, select, [contenteditable=true]");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen(value => !value); return; }
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < tabs.length) { const selectedTab = tabs[index]; if (selectedTab) { event.preventDefault(); changeTab(selectedTab.id); } }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, hasUnsavedChanges]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applySystemPreference = () => {
      const saved = window.localStorage.getItem("muchera-theme");
      if (saved && saved !== "system") return;
      document.documentElement.classList.add("admin-theme-transition");
      window.setTimeout(() => document.documentElement.classList.remove("admin-theme-transition"), 200);
      document.documentElement.classList.toggle("dark", media.matches);
      setDarkMode(media.matches);
    };
    media.addEventListener("change", applySystemPreference);
    return () => media.removeEventListener("change", applySystemPreference);
  }, []);
  useEffect(() => {
    const sync = () => setDarkMode(document.documentElement.classList.contains("dark"));
    window.addEventListener("muchera-theme-change", sync);
    return () => window.removeEventListener("muchera-theme-change", sync);
  }, []);
  function changeTab(next: AdminTab) {
    if (hasUnsavedChanges && !window.confirm("You have unsaved studio profile changes. Leave without saving?")) return false;
    void navigate({ to: "/admin", search: (previous) => ({ ...previous, tab: next }), replace: false });
    return true;
  }
  function toggleTheme() {
    document.documentElement.classList.add("admin-theme-transition");
    window.setTimeout(() => document.documentElement.classList.remove("admin-theme-transition"), 200);
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("muchera-theme", next ? "dark" : "light");
    window.dispatchEvent(new CustomEvent("muchera-theme-change", { detail: next ? "dark" : "light" }));
    setDarkMode(next);
  }
  async function signOut() {
    if (hasUnsavedChanges && !window.confirm("You have unsaved studio profile changes. Sign out without saving?")) return;
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }


  const firstName = access.data?.email?.split("@")[0]?.split(/[._-]/)[0] ?? "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstNewEnquiry = enquiries.find(item => item.status === "new");
  const firstReplyProject = projectSummary.data?.find(item => ["submitted", "reviewing"].includes(item.status) && !item.progress_note?.trim());
  const firstPaymentProject = projectSummary.data?.find(item => item.payment_stage === "not_agreed");
  const waitingProjectCount = projectSummary.data?.filter(item => ["submitted", "reviewing"].includes(item.status) && !item.progress_note?.trim()).length ?? 0;
  const paymentAttentionCount = projectSummary.data?.filter(item => item.payment_stage === "not_agreed").length ?? 0;
  const firstAwaitingQuote = quoteQueue.data?.[0];
  const quoteAttentionCount = quoteQueue.data?.length ?? 0;
  const attentionCount = newCount + waitingProjectCount + paymentAttentionCount + quoteAttentionCount;
  const recentActivity = [
    ...enquiries.map(item => ({ key: `enquiry-${item.id}`, kind: "New enquiry", title: item.service_name, detail: item.customer_name, date: item.created_at })),
    ...enquiryStatusEvents.map(item => ({ key: `status-${item.id}-${item.date}`, kind: "Enquiry status changed", title: item.title, detail: `${item.customer} · ${item.status}`, date: item.date })),
    ...(projectSummary.data ?? []).map(item => ({ key: `project-${item.id}`, kind: "Project updated", title: item.title, detail: item.progress_note || item.status.replace(/_/g, " "), date: item.updated_at })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);
  const relativeTime = (value: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return <div className="admin-shell min-h-screen">
    <header className="admin-topbar sticky top-0 z-40 border-b">
      <div className="admin-topbar-inner mx-auto flex min-h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3"><Logo className="admin-logo" onClick={event => { if (hasUnsavedChanges && !window.confirm("You have unsaved studio profile changes. Leave without saving?")) event.preventDefault(); }} /><span className="hidden h-6 w-px bg-[var(--admin-border)] sm:block" /><span className="hidden text-xs font-semibold tracking-[.14em] text-muted-foreground sm:block">STUDIO</span></div>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="admin-live inline-flex items-center gap-2 rounded-full border px-2.5 py-2 text-xs font-semibold sm:px-3" aria-live="polite"><span className="admin-live-dot" /><span className="hidden sm:inline">{liveConnected ? "Live" : "Polling"} · synced {syncAge}</span><span className="sm:hidden">{liveConnected ? "Live" : "Sync"}</span></span>
          <button type="button" onClick={() => setPaletteOpen(true)} className="admin-search hidden h-10 items-center gap-2 rounded-full border px-3 text-left sm:flex"><Search className="h-4 w-4 text-muted-foreground" /><span className="w-36 text-xs text-muted-foreground lg:w-48">Search workspace</span><kbd className="admin-shortcut">Ctrl / ⌘ K</kbd></button>
          <Button type="button" variant="ghost" size="icon" aria-label="Search workspace" onClick={() => setPaletteOpen(true)} className="admin-search-mobile h-11 w-11 rounded-full sm:hidden"><Search className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"} onClick={toggleTheme} className="admin-icon-button h-10 w-10 rounded-full">{darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
          <span title={access.data?.email} className="max-w-20 truncate text-[9px] text-muted-foreground sm:max-w-48 sm:text-xs">{access.data?.email}</span>
          <Button variant="outline" size="pill" onClick={signOut} className="admin-signout"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">Sign out</span></Button>
        </div>
      </div>
    </header>

    <div className={`admin-connect-workspace mx-auto max-w-[1440px] px-4 pb-24 pt-7 sm:px-6 sm:pt-10 lg:px-8 ${tab === "messages" ? "is-connect-active" : ""}`}>
      {access.isLoading ? <ContentLoading label="Preparing your workspace…" layout="workspace" /> : access.isError ? <div role="alert" className="mx-auto my-16 max-w-lg rounded-3xl border border-destructive/30 p-8 text-center text-sm text-destructive">Studio access could not be verified. Refresh the page and try again.</div> : !access.data?.isAdmin ? <div className="mx-auto my-16 max-w-lg rounded-3xl border bg-card p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-muted"><Settings2 /></div><h2 className="mt-5 font-display text-2xl">Admin access required</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">This account does not have studio admin permissions. Sign in with the studio owner's confirmed account.</p><Button asChild variant="brand" className="mt-6"><Link to="/auth">Go to sign in</Link></Button></div> : <>
        <div className="admin-page-intro mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--admin-accent)]">MUCHERA ORIGIN / CONTROL ROOM</p><h1 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">{greeting}, {firstName}.</h1><p className="mt-2 text-sm text-muted-foreground">Your studio at a glance. {attentionCount > 0 ? `${attentionCount} items are waiting for your attention.` : "You're up to date with incoming work."}</p></div><p className="text-xs text-muted-foreground">Studio workspace</p></div>
        <div className="grid min-w-0 gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
          <aside className={`hidden lg:block ${sidebarCollapsed ? "w-16" : "w-52 xl:w-60"}`}>
            <nav aria-label="Studio workspace sections" className="sticky top-24 rounded-2xl border border-[var(--admin-border)] bg-card p-2">
              <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-end"} px-1 pb-2`}><button type="button" onClick={() => setSidebarCollapsed(value => !value)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</button></div>
              {[
                { heading: "TODAY", items: [{ id: "overview" as AdminTab, label: "Today", icon: LayoutDashboard }, { id: "tasks" as AdminTab, label: "Tasks", icon: ListTodo }] },
                { heading: "INBOX", items: [{ id: "messages" as AdminTab, label: "Muchera Connect", icon: MessageSquareText }] },
                { heading: "WORK", items: [{ id: "projects" as AdminTab, label: "Projects", icon: BriefcaseBusiness }, { id: "print-orders" as AdminTab, label: "Print orders", icon: Printer }, { id: "custom-offers" as AdminTab, label: "Custom offers", icon: FileText }] },
                { heading: "MONEY", items: [{ id: "payments" as AdminTab, label: "Payment reconciliation", icon: ReceiptText }, { id: "refunds" as AdminTab, label: "Refunds & credit notes", icon: RotateCcw }, { id: "finance" as AdminTab, label: "Finance", icon: Banknote }] },
                { heading: "INSIGHTS", items: [{ id: "analytics" as AdminTab, label: "Analytics", icon: Activity }, { id: "portfolio" as AdminTab, label: "Portfolio", icon: BriefcaseBusiness }] },
                { heading: "GOVERNANCE", items: [{ id: "privacy" as AdminTab, label: "Privacy Centre", icon: ShieldCheck }] },
                { heading: "PREFERENCES", items: [{ id: "settings" as AdminTab, label: "Settings", icon: Settings2 }] },
              ].map(group => <section key={group.heading} className="mb-3 last:mb-0">
                {!sidebarCollapsed && <p className="px-3 pb-1 pt-3 text-[10px] font-semibold tracking-[.16em] text-muted-foreground">{group.heading}</p>}
                {group.items.map(({ id, label, icon: Icon }) => <button key={id} id={`admin-tab-desktop-${id}`} type="button" aria-current={(id === "messages" && ["messages", "enquiries", "support"].includes(tab)) || tab === id ? "page" : undefined} onClick={() => changeTab(id)} className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors ${sidebarCollapsed ? "justify-center" : ""} ${((id === "messages" && ["messages", "enquiries", "support"].includes(tab)) || tab === id) ? "bg-[var(--admin-accent-soft)] font-semibold text-[var(--admin-accent)]" : "text-foreground hover:bg-muted"}`} title={sidebarCollapsed ? label : undefined}>
                  <Icon className="h-4 w-4 shrink-0" />{!sidebarCollapsed && <span className="min-w-0 flex-1">{label}</span>}
                  {id === "messages" && unreadConnectCount > 0 && <span className="connect-unread-badge">{unreadConnectCount > 99 ? "99+" : unreadConnectCount}</span>}
                </button>)}
              </section>)}
            </nav>
          </aside>
          <div className="min-w-0">
            <div key={tab} id={`admin-panel-${tab}`} className="admin-panel" role="tabpanel" aria-label={tabs.find(item => item.id === tab)?.label} tabIndex={0}>
          {tab === "overview" && <section>
            <StudioToday onOpen={item => {
              if (item.kind === "task") changeTab("tasks");
              else if (item.kind === "message") changeTab("messages");
              else if (item.kind === "order") changeTab("print-orders");
              else if (item.kind === "support") changeTab("support");
              else if (item.kind === "enquiry") { if (changeTab("enquiries")) { setFilter("new"); setFocusedEnquiryId(item.id); } }
              else if (changeTab("projects")) { setProjectFilter("all"); setFocusedProjectId(item.id); }
            }} />
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">OVERVIEW</p><h2 className="mt-1 font-display text-2xl">Your studio pulse</h2><p className="mt-1 text-sm text-muted-foreground">{attentionCount} items may need your attention today.</p></div><span className="admin-live inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs"><span className="admin-live-dot" />Live overview</span></div>
            <section className="admin-attention mt-6 rounded-2xl border p-5 sm:p-6"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[var(--admin-accent)]" /><h3 className="font-semibold">Needs your attention</h3></div><div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(list.isLoading || projectSummary.isLoading || quoteQueue.isLoading) && <p className="text-sm text-muted-foreground">Checking for items that need you…</p>}
              {(list.isError || projectSummary.isError || quoteQueue.isError) && <p role="alert" className="text-sm text-destructive">Some studio data could not be loaded. Refresh to retry.</p>}
              {newCount > 0 && <button type="button" onClick={() => { if (changeTab("enquiries")) { setFilter("new"); if (firstNewEnquiry) setFocusedEnquiryId(firstNewEnquiry.id); } }} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-left text-sm"><span>{newCount} new {newCount === 1 ? "enquiry" : "enquiries"} waiting for your reply</span><ArrowUpRight className="h-4 w-4 shrink-0" /></button>}
              {(projectSummary.data?.filter(p => ["submitted", "reviewing"].includes(p.status) && !p.progress_note?.trim()).length ?? 0) > 0 && <button type="button" onClick={() => { if (changeTab("projects")) { setProjectFilter("submitted"); if (firstReplyProject) setFocusedProjectId(firstReplyProject.id); } }} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-left text-sm"><span>{projectSummary.data?.filter(p => ["submitted", "reviewing"].includes(p.status) && !p.progress_note?.trim()).length} projects need their first reply</span><ArrowUpRight className="h-4 w-4 shrink-0" /></button>}
              {(projectSummary.data?.filter(p => p.payment_stage === "not_agreed").length ?? 0) > 0 && <button type="button" onClick={() => { if (changeTab("projects")) { setProjectFilter("all"); if (firstPaymentProject) setFocusedProjectId(firstPaymentProject.id); } }} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-left text-sm"><span>{paymentAttentionCount} projects have payment terms to agree</span><ArrowUpRight className="h-4 w-4 shrink-0" /></button>}
              {quoteAttentionCount > 0 && <button type="button" onClick={() => { if (changeTab("projects") && firstAwaitingQuote) { setProjectFilter("all"); setFocusedProjectId(firstAwaitingQuote.project_id); } }} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-left text-sm"><span>{quoteAttentionCount} sent {quoteAttentionCount === 1 ? "quote is" : "quotes are"} waiting for a client response</span><ArrowUpRight className="h-4 w-4 shrink-0" /></button>}
              {!list.isLoading && !projectSummary.isLoading && !quoteQueue.isLoading && !list.isError && !projectSummary.isError && !quoteQueue.isError && newCount === 0 && waitingProjectCount === 0 && paymentAttentionCount === 0 && quoteAttentionCount === 0 && <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">All caught up. Nothing needs your attention right now.</p>}
            </div></section>
            {(() => {
              const enquirySpark = lastSevenCounts(enquiries, item => item.created_at);
              const projectSpark = lastSevenCounts(projectSummary.data ?? [], item => item.created_at);
              const metrics = [
                { label: "All enquiries", value: enquiries.length, icon: Mail, note: "Customer requests", spark: enquirySpark, delta: sevenDayDelta(enquiries, item => item.created_at), action: () => { setFilter("all"); changeTab("enquiries"); } },
                { label: "New", value: newCount, icon: Sparkles, note: newCount === 0 ? "All caught up" : "Awaiting your reply", spark: lastSevenCounts(enquiries.filter(item => item.status === "new"), item => item.created_at), delta: sevenDayDelta(enquiries.filter(item => item.status === "new"), item => item.created_at), action: () => { setFilter("new"); changeTab("enquiries"); } },
                { label: "In progress", value: activeCount, icon: Clock3, note: "Being handled", spark: lastSevenCounts(enquiries.filter(item => item.status === "in progress"), item => item.created_at), delta: sevenDayDelta(enquiries.filter(item => item.status === "in progress"), item => item.created_at), action: () => { setFilter("in progress"); changeTab("enquiries"); } },
                { label: "Completed", value: doneCount, icon: CheckCircle2, note: "Marked as done", spark: lastSevenCounts(enquiries.filter(item => item.status === "done"), item => item.created_at), delta: sevenDayDelta(enquiries.filter(item => item.status === "done"), item => item.created_at), action: () => { setFilter("done"); changeTab("enquiries"); } },
                { label: "Total projects", value: projectSummary.data?.length ?? 0, icon: BriefcaseBusiness, note: "All client briefs", spark: projectSpark, delta: sevenDayDelta(projectSummary.data ?? [], item => item.created_at), action: () => { setProjectFilter("all"); changeTab("projects"); } },
                { label: "Active", value: projectSummary.data?.filter(p => !["delivered", "completed", "cancelled"].includes(p.status)).length ?? 0, icon: Clock3, note: "Moving through the studio", spark: lastSevenCounts((projectSummary.data ?? []).filter(p => !["delivered", "completed", "cancelled"].includes(p.status)), item => item.created_at), delta: sevenDayDelta((projectSummary.data ?? []).filter(p => !["delivered", "completed", "cancelled"].includes(p.status)), item => item.created_at), action: () => { setProjectFilter("active"); changeTab("projects"); } },
                { label: "Delivered", value: projectSummary.data?.filter(p => p.status === "delivered").length ?? 0, icon: CheckCircle2, note: "Completed handovers", spark: lastSevenCounts((projectSummary.data ?? []).filter(p => p.status === "delivered"), item => item.created_at), delta: sevenDayDelta((projectSummary.data ?? []).filter(p => p.status === "delivered"), item => item.created_at), action: () => { setProjectFilter("delivered"); changeTab("projects"); } },
              ];
              return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(({ label, value, icon: Icon, note, spark, delta, action }) => <button key={label} type="button" onClick={action} className="admin-stat-card rounded-2xl border bg-card p-4 text-left sm:p-5"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Icon className="h-4 w-4" />{label}</span><div className="mt-3 flex items-end justify-between gap-2"><p className="font-display text-3xl tabular-nums">{list.isLoading || projectSummary.isLoading || list.isError || projectSummary.isError ? "—" : <AnimatedCount value={value} />}</p><MiniSparkline values={spark} /></div><div className="mt-1 flex flex-wrap items-center gap-2"><p className={`text-xs ${value === 0 && label === "New" ? "admin-zero-state" : "text-muted-foreground"}`}>{note}</p>{delta !== null && delta !== undefined && <span className="admin-delta-chip">{delta > 0 ? `+${delta}` : delta} vs prior 7d</span>}</div></button>)}</div>;
            })()}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-xl">Recent enquiries</h3><p className="mt-1 text-sm text-muted-foreground">The latest requests from your clients.</p></div><Button variant="outline" size="pill" onClick={() => changeTab("enquiries")}>View all <ArrowUpRight className="h-4 w-4" /></Button></div>
            {list.isLoading ? <div className="admin-loading mt-4 rounded-2xl border p-8 text-sm text-muted-foreground">Loading recent activity…</div> : list.isError ? <p role="alert" className="mt-4 rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">Recent enquiries could not be loaded. Refresh to try again.</p> : enquiries.length === 0 ? <div className="admin-empty mt-4 rounded-2xl border border-dashed p-8 text-center"><p className="font-medium">Your inbox is clear</p><p className="mt-1 text-sm text-muted-foreground">New service enquiries will show up here.</p></div> : <div className="mt-4 grid gap-3 sm:grid-cols-2">{enquiries.slice(0, 4).map(r => <article key={r.id} className="admin-stat-card rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">{r.department}</p><h4 className="mt-1 font-semibold">{r.service_name}</h4><p className="mt-1 text-sm text-muted-foreground">{r.customer_name}</p><span className={`admin-status-pill status-enquiry-${r.status === "new" ? "new" : r.status === "done" ? "done" : "progress"} mt-3`}><i />{r.status}</span></article>)}</div>}
            <section className="admin-activity mt-8" aria-labelledby="activity-heading"><div className="mb-4"><h3 id="activity-heading" className="font-display text-xl">Recent activity</h3><p className="mt-1 text-sm text-muted-foreground">A running view of new requests and project movement.</p></div>{recentActivity.length === 0 ? <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">Activity will appear here as clients get in touch and projects move forward.</p> : <ol className="admin-activity-list">{recentActivity.map(item => <li key={item.key}><span className="admin-activity-dot" /><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold uppercase tracking-[.1em] text-[var(--admin-accent)]">{item.kind}</p><p className="mt-1 truncate text-sm font-semibold">{item.title}</p><p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{item.detail}</p></div><time className="shrink-0 text-xs text-muted-foreground" dateTime={item.date} title={new Date(item.date).toLocaleDateString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric" })}>{relativeTime(item.date)}</time></li>)}</ol>}</section>
          </section>}
          {tab === "projects" && <StudioDashboard initialFilter={projectFilter} focusedProjectId={focusedProjectId} onProjectFocusHandled={() => setFocusedProjectId(null)} highlightedProjectIds={recentProjectIds} />}
          {["messages", "enquiries", "support"].includes(tab) && <AdminUnifiedInbox activeSection={tab as "messages" | "enquiries" | "support"} onSectionChange={section => changeTab(section)} enquiryProps={{ enquiries, loading: list.isLoading, error: !!list.error, filter, onFilter: setFilter, highlightedIds: recentEnquiryIds, focusedEnquiryId, onEnquiryFocusHandled: () => setFocusedEnquiryId(null), onStatusChanged: event => setEnquiryStatusEvents(current => [event, ...current].slice(0, 12)) }} />}
          {tab === "print-orders" && <AdminPrintOrders />}
          {tab === "custom-offers" && <AdminCustomOffers />}
          {tab === "tasks" && <AdminTasks />}
          {tab === "finance" && <AdminFinance />}
          {tab === "payments" && <AdminPaymentReconciliation />}
          {tab === "refunds" && <AdminRefunds />}
          {tab === "analytics" && <AdminProjectAnalytics />}
          {tab === "privacy" && <AdminPrivacyCentre />}
          {tab === "portfolio" && <AdminPortfolioManager />}
          
          
          {tab === "settings" && <StudioProfileForm onDirtyChange={setHasUnsavedChanges} />}
            </div>
          </div>
        </div>
      </>}
    </div>
    <CommandDialog open={paletteOpen} onOpenChange={setPaletteOpen}>
      <CommandInput placeholder="Search projects, enquiries or jump to a section…" />
      <CommandList className="admin-command-list">
        <CommandEmpty>No matching projects or enquiries.</CommandEmpty>
        <CommandGroup heading="Workspace">
          {tabs.map((item, index) => <CommandItem key={item.id} value={item.label} onSelect={() => { setPaletteOpen(false); changeTab(item.id); }}><item.icon className="h-4 w-4" />{item.label}<CommandShortcut>{index + 1}</CommandShortcut></CommandItem>)}
        </CommandGroup>
        {!!projectSummary.data?.length && <CommandGroup heading="Projects">{projectSummary.data.map(project => <CommandItem key={project.id} value={`project ${project.title}`} onSelect={() => { if (changeTab("projects")) { setPaletteOpen(false); setFocusedProjectId(project.id); setProjectFilter("all"); } }}><BriefcaseBusiness className="h-4 w-4" /><span className="min-w-0 flex-1 truncate">{project.title}</span><CommandShortcut>Project</CommandShortcut></CommandItem>)}</CommandGroup>}
        {!!enquiries.length && <CommandGroup heading="Enquiries">{enquiries.map(enquiry => <CommandItem key={enquiry.id} value={`enquiry ${enquiry.service_name} ${enquiry.customer_name}`} onSelect={() => { if (changeTab("enquiries")) { setPaletteOpen(false); setFocusedEnquiryId(enquiry.id); setFilter("all"); } }}><Mail className="h-4 w-4" /><span className="min-w-0 flex-1 truncate">{enquiry.service_name} · {enquiry.customer_name}</span><CommandShortcut>Enquiry</CommandShortcut></CommandItem>)}</CommandGroup>}
      </CommandList>
    </CommandDialog>
    <nav aria-label="Studio navigation" className="admin-mobile-tabs">
      {([{ id: "overview", label: "Today", icon: LayoutDashboard }, { id: "messages", label: "Connect", icon: MessageSquareText }, { id: "projects", label: "Work", icon: BriefcaseBusiness }] as const).map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={tab === id || (id === "messages" && ["enquiries", "support"].includes(tab)) || (id === "projects" && ["print-orders", "custom-offers"].includes(tab)) ? "page" : undefined} onClick={() => changeTab(id)}><span className="admin-mobile-tab-icon"><Icon className="h-5 w-5" />{id === "messages" && unreadConnectCount > 0 && <span className="connect-unread-badge">{unreadConnectCount > 99 ? "99+" : unreadConnectCount}</span>}</span><span>{label}</span></button>)}
      <button type="button" aria-label="More workspace sections" onClick={() => setPaletteOpen(true)}><MoreHorizontal className="h-5 w-5" /><span>More</span></button>
    </nav>
  </div>;
}
