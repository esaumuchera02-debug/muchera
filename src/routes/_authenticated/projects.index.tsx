import { createFileRoute, Link } from "@tanstack/react-router";
import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { BriefAssistant } from "@/components/site/BriefAssistant";
import { ProjectSubmission } from "@/components/site/ProjectSubmission";
import { ProjectsList } from "@/components/site/ProjectsList";
import { ProjectFileVault } from "@/components/site/ProjectFileVault";
import { PrintOrderHistoryPanel } from "@/components/site/PrintOrderHistoryPanel";
import { ClientSupportTickets } from "@/components/site/ClientSupportTickets";
import { MucheraConnectInbox } from "@/components/site/MucheraConnectInbox";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { supabase } from "@/integrations/supabase/client";
import { studioProfileQuery } from "@/lib/studio-profile";
import { projectsQuery } from "@/lib/projects";
import { ArrowRight, CheckCircle2, CircleHelp, Clock3, FileText, FolderOpen, LogOut, Plus, Sparkles, UserRound, ShoppingBag, MessageCircle } from "lucide-react";
import { InvoicesPanel, ProfilePanel } from "@/components/site/ClientAccountPanels";
import { ClientPrivacyRequests } from "@/components/site/ClientPrivacyRequests";
import { AccountSettingsPanel } from "@/components/site/AccountSettingsPanel";
import { useUnreadProjectMessageCount } from "@/lib/project-unread";

const searchSchema = z.object({ tab: z.enum(["home", "orders", "files-invoices", "account", "projects", "invoices", "print-orders", "files", "profile", "new", "help", "connect"]).catch("home"), projectId: z.string().uuid().optional(), quoteId: z.string().uuid().optional(), serviceDepartment: z.string().optional() }).catch({ tab: "home" });
export const Route = createFileRoute("/_authenticated/projects/")({
  staticData: { sitemap: false },
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  pendingComponent: () => <main className="client-workspace container-x py-8"><div className="client-welcome h-52 animate-pulse rounded-3xl border border-line bg-card" /><div className="mt-6 h-12 animate-pulse rounded-2xl bg-muted" /><div className="mt-6 grid gap-3"><div className="h-48 animate-pulse rounded-2xl border border-line bg-card" /><div className="h-48 animate-pulse rounded-2xl border border-line bg-card" /></div></main>,
  head: () => { const head = pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Your private MUCHERA ORIGIN workspace to track creative projects, review invoices and receive completed files."); return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] }; },
  component: ClientWorkspace,
  errorComponent: ProjectsRouteError,
});

function ProjectsRouteError({ error, reset }: { error: unknown; reset: () => void }) {
  const queryClient = useQueryClient();
  const retry = () => {
    // Clear the failed cached request before resetting the route boundary. This
    // ensures Try again starts a fresh Supabase request instead of replaying a
    // cached error state after a transient auth/network failure.
    queryClient.removeQueries({ queryKey: ["projects", "client"] });
    reset();
  };
  console.error("[Client workspace] Projects route failed to load.", error);
  return <section className="container-x py-16"><div className="mx-auto max-w-lg rounded-3xl border border-line bg-card p-8 text-center"><h1 className="font-display text-3xl">Your projects could not load</h1><p className="mt-3 text-sm text-muted-foreground">Your account and submitted briefs are safe. The workspace hit a temporary loading error.</p><div className="mt-6 flex flex-wrap justify-center gap-2"><Button variant="brand" onClick={retry}>Try again</Button><Button asChild variant="outline"><Link to="/auth">Sign in again</Link></Button></div></div></section>;
}

class WorkspaceTabErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: Error) {
    console.error("[Client workspace] Tab failed to render.", error);
  }

  override render() {
    if (this.state.hasError) {
      return <section role="alert" className="rounded-2xl border border-line bg-card p-6">
        <h2 className="font-semibold">This section could not load</h2>
        <p className="mt-1 text-sm text-muted-foreground">The rest of your workspace is still available. Retry this section.</p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => this.setState({ hasError: false })}>Retry section</Button>
      </section>;
    }
    return this.props.children;
  }
}

const tabs = [{ id: "projects", label: "My projects", icon: FolderOpen }, { id: "invoices", label: "Invoices", icon: FileText }, { id: "print-orders", label: "Print orders", icon: ShoppingBag }, { id: "files", label: "My files", icon: FolderOpen }, { id: "profile", label: "Profile", icon: UserRound }, { id: "new", label: "New project", icon: Plus }, { id: "help", label: "Help", icon: CircleHelp }, { id: "connect", label: "Messages", icon: MessageCircle }] as const;
const navigationItems = [{ id: "home", label: "Home", icon: FolderOpen }, { id: "connect", label: "Messages", icon: MessageCircle }, { id: "orders", label: "Orders", icon: ShoppingBag }, { id: "files-invoices", label: "Files & invoices", icon: FileText }, { id: "account", label: "Account", icon: UserRound }] as const;
function greeting(timestamp = Date.now()) { const hour = Number(new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", hour: "2-digit", hourCycle: "h23" }).format(new Date(timestamp))); return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"; }
function studioIsOpen(hours: string | undefined, timestamp: number): boolean | null {
  if (!hours) return null;
  const match = hours.match(/([A-Za-z]+)\s*[–-]\s*([A-Za-z]+),?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (!match || !match[1] || !match[2] || !match[3] || !match[5] || !match[6] || !match[8]) return null;
  const startLabel = match[1];
  const endLabel = match[2];
  const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const startDay = days.findIndex(day => day.toLowerCase().startsWith(startLabel.toLowerCase()));
  const endDay = days.findIndex(day => day.toLowerCase().startsWith(endLabel.toLowerCase()));
  if (startDay < 0 || endDay < 0) return null;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone:"Africa/Nairobi", weekday:"long", hour:"2-digit", minute:"2-digit", hourCycle:"h23" }).formatToParts(new Date(timestamp));
  const weekday = parts.find(part => part.type === "weekday")?.value ?? "";
  const day = days.indexOf(weekday);
  const hour = Number(parts.find(part => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find(part => part.type === "minute")?.value ?? 0);
  const toMinutes = (h: string, m: string | undefined, meridiem: string) => ((Number(h) % 12) + (meridiem.toLowerCase() === "pm" ? 12 : 0)) * 60 + Number(m ?? 0);
  const start = toMinutes(match[3], match[4], match[5]);
  const end = toMinutes(match[6], match[7], match[8]);
  const dayIsOpen = startDay <= endDay ? day >= startDay && day <= endDay : day >= startDay || day <= endDay;
  return dayIsOpen && hour * 60 + minute >= start && hour * 60 + minute < end;
}

function ClientWorkspace() {
  const unreadMessages = useUnreadProjectMessageCount();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const profile = useQuery(studioProfileQuery);
  const projects = useQuery(projectsQuery());
  const [clock, setClock] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 60000); return () => window.clearInterval(timer); }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      setFullName(String(user?.user_metadata?.["full_name"] ?? user?.user_metadata?.["name"] ?? "").trim());
      setName(String(user?.user_metadata?.["full_name"] ?? user?.user_metadata?.["name"] ?? "").trim().split(/\s+/)[0] ?? "");
      setEmail(user?.email ?? "");
    });
  }, []);
  const activeTab = search.tab;
  const changeTab = (tab: typeof tabs[number]["id"]) => { void navigate({ search: { tab }, replace: false }); };
  const title = name ? `${greeting(clock)}, ${name}` : greeting(clock);
  const projectRows = projects.data ?? [];
  const monthKey = (value: string | number | Date) => {
    const parts = new Intl.DateTimeFormat("en", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit" }).formatToParts(new Date(value));
    return `${parts.find(part => part.type === "year")?.value}-${parts.find(part => part.type === "month")?.value}`;
  };
  const currentMonth = monthKey(clock);
  const monthProjects = projectRows.filter(project => monthKey(project.created_at) === currentMonth).length;
  const nextYear = Number(currentMonth.slice(0, 4)) + 1;
  const latest = projectRows[0];
  const needsReview = projectRows.filter(project => project.status === "client_review");
  const activeProjects = projectRows.filter(project => project.status !== "delivered");
  const completedProjects = projectRows.filter(project => project.status === "delivered");
  const summary = latest ? latest.status === "client_review" ? `${latest.title} is ready for your review.` : latest.status === "delivered" ? `All caught up. ${latest.title} was delivered on ${new Date(latest.updated_at).toLocaleDateString("en-KE", { day:"2-digit", month:"2-digit", year:"numeric", timeZone:"Africa/Nairobi" })}.` : `${latest.title}: your project updates will appear here.` : "Your projects and studio updates will appear here.";
  const panel = useMemo(() => activeTab, [activeTab]);
  return <main className={`client-workspace container-x ${activeTab === "connect" ? "flex h-[100dvh] min-h-0 flex-col overflow-hidden px-0 py-0 pb-0 sm:py-0" : "py-6 pb-28 sm:py-10"}`}>
    <div className={`grid min-w-0 gap-6 ${activeTab === "connect" ? "h-full min-h-0 flex-1 grid-cols-1" : "lg:grid-cols-[15rem_minmax(0,1fr)]"}`}>
    <aside className={activeTab === "connect" ? "hidden" : "flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start"}>
      {activeTab !== "connect" && <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-sm font-bold text-[var(--admin-accent)]">{(fullName || email).slice(0, 1).toUpperCase() || "U"}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{fullName || "Your account"}</span><span className="block truncate text-xs text-muted-foreground">{email}</span></span></div>}
      <nav aria-label="Client space" className="hidden min-w-0 gap-1 overflow-x-auto rounded-2xl border border-line bg-card p-1.5 md:flex md:flex-row md:flex-nowrap lg:flex-col lg:overflow-visible">
        {navigationItems.map(({ id, label, icon: Icon }) => {
          const selected = id === "home" ? ["home", "projects"].includes(activeTab) : id === "connect" ? activeTab === "connect" : id === "orders" ? ["orders", "projects", "print-orders", "new"].includes(activeTab) : id === "files-invoices" ? ["files-invoices", "files", "invoices"].includes(activeTab) : ["account", "profile", "help"].includes(activeTab);
          return <button key={id} type="button" aria-current={selected ? "page" : undefined} onClick={() => changeTab(id as typeof tabs[number]["id"])} className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors ${selected ? "bg-[var(--admin-accent-soft)] font-semibold text-[var(--admin-accent)]" : "text-foreground hover:bg-muted"}`}><span className="inline-flex"><Icon className="h-4 w-4" /></span><span>{label}</span>{id === "connect" && unreadMessages > 0 && <span className="connect-unread-badge">{unreadMessages > 99 ? "99+" : unreadMessages}</span>}</button>;
        })}
        <button type="button" onClick={() => void supabase.auth.signOut()} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted lg:mt-1 lg:border-t lg:border-line"><LogOut className="h-4 w-4" />Sign out</button>
      </nav>
      <div className="hidden rounded-2xl bg-muted/60 p-4 lg:block"><p className="text-sm font-semibold">Need help with a project?</p><p className="mt-1 text-xs text-muted-foreground">WhatsApp {profile.data?.whatsapp_number || profile.data?.phone || "the studio"}</p></div>
    </aside>
    <div className={activeTab === "connect" ? "min-w-0 h-full min-h-0 flex flex-col overflow-hidden" : "min-w-0"}>
    <WorkspaceTabErrorBoundary key={panel}>
    <div className={`client-tab-panel ${activeTab === "connect" ? "flex h-full min-h-0 flex-1 flex-col overflow-hidden" : ""}`} role="tabpanel" id={`client-panel-${activeTab}`} aria-live="polite">
      {(activeTab === "projects" || activeTab === "home") && <section><h1 className="font-display text-3xl sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-muted-foreground">Track your projects, see studio updates and download finished files. {summary}</p><p className="mt-3 inline-flex rounded-lg border border-line bg-muted/35 px-3 py-2 text-xs text-muted-foreground">This month: <span className="ml-1 font-semibold text-foreground">{monthProjects} studio projects.</span> <span className="ml-1">Building your {nextYear} story.</span></p><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{ l: "Total projects", v: projectRows.length, i: FolderOpen }, { l: "In progress", v: activeProjects.length, i: Clock3 }, { l: "Ready for review", v: needsReview.length, i: Sparkles }, { l: "Completed", v: completedProjects.length, i: CheckCircle2 }].map(c => <div key={c.l} className="rounded-2xl border border-line bg-card p-4"><p className="flex items-center gap-2 font-display text-2xl"><c.i className="h-4 w-4 text-muted-foreground" />{c.v}</p><p className="mt-1 text-xs text-muted-foreground">{c.l}</p></div>)}</div>
        <div className="mt-7">
          <div className="mb-3"><h2 className="text-sm font-semibold">Quick access</h2><p className="mt-1 text-xs text-muted-foreground">Jump straight to what you need.</p></div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button type="button" onClick={() => changeTab("new")} className="group flex min-h-24 items-center justify-between gap-2 rounded-2xl border border-line bg-card p-3 text-left transition-colors hover:border-[var(--admin-accent)] hover:bg-muted/30 sm:p-4"><span className="min-w-0"><span className="block text-sm font-semibold">Start a project</span><span className="mt-1 block text-xs text-muted-foreground">Send a new brief</span></span><Plus className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></button>
            <button type="button" onClick={() => changeTab("invoices")} className="group flex min-h-24 items-center justify-between gap-2 rounded-2xl border border-line bg-card p-3 text-left transition-colors hover:border-[var(--admin-accent)] hover:bg-muted/30 sm:p-4"><span className="min-w-0"><span className="block text-sm font-semibold">Invoices</span><span className="mt-1 block text-xs text-muted-foreground">Payments and balances</span></span><FileText className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></button>
            <button type="button" onClick={() => changeTab("print-orders")} className="group flex min-h-24 items-center justify-between gap-2 rounded-2xl border border-line bg-card p-3 text-left transition-colors hover:border-[var(--admin-accent)] hover:bg-muted/30 sm:p-4"><span className="min-w-0"><span className="block text-sm font-semibold">Print orders</span><span className="mt-1 block text-xs text-muted-foreground">Track or reorder</span></span><ShoppingBag className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></button>
            <button type="button" onClick={() => changeTab("files")} className="group flex min-h-24 items-center justify-between gap-2 rounded-2xl border border-line bg-card p-3 text-left transition-colors hover:border-[var(--admin-accent)] hover:bg-muted/30 sm:p-4"><span className="min-w-0"><span className="block text-sm font-semibold">My files</span><span className="mt-1 block text-xs text-muted-foreground">Find delivered work</span></span><FolderOpen className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></button>
          </div>
        </div>
        {needsReview.length > 0 && <aside className="mt-5 rounded-2xl border border-[var(--admin-accent)]/30 bg-[var(--admin-accent-soft)] p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">{needsReview.length} project{needsReview.length === 1 ? "" : "s"} ready for your review</p><p className="mt-1 text-xs text-muted-foreground">Open a project to review the latest work and send your feedback.</p></div><Sparkles className="h-5 w-5 shrink-0 text-[var(--admin-accent)]" /></div><div className="mt-3 flex flex-wrap gap-2">{needsReview.slice(0, 3).map(project => <Link key={project.id} to="/projects/$project" params={{project:project.id}} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-background px-4 text-xs font-semibold hover:border-[var(--admin-accent)]">{project.title}<ArrowRight className="h-3.5 w-3.5" /></Link>)}</div></aside>}
        <div className="mt-7"><ProjectsList /></div></section>}
      {activeTab === "orders" && <section><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="client-kicker">YOUR ORDERS</p><h1 className="mt-2 font-display text-3xl">Orders</h1><p className="mt-1 text-sm text-muted-foreground">Manage creative projects and print orders in one place.</p></div><Button variant="brand" size="pill" onClick={() => changeTab("new")}><Plus className="h-4 w-4" />New project</Button></div><div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><h2 className="font-semibold">Creative projects</h2><div className="mt-3"><ProjectsList /></div></div><div className="mt-5 rounded-2xl border border-line bg-card p-4 sm:p-5"><h2 className="font-semibold">Print orders</h2><div className="mt-3"><PrintOrderHistoryPanel /></div></div></section>}
      {(activeTab === "files-invoices") && <section className="space-y-6"><div><p className="client-kicker">YOUR DOCUMENTS</p><h1 className="mt-2 font-display text-3xl">Files &amp; invoices</h1><p className="mt-1 text-sm text-muted-foreground">Find shared project files, invoices and payment records.</p></div><InvoicesPanel projectTitles={Object.fromEntries((projects.data ?? []).map(p => [p.id, p.title]))} /><ProjectFileVault /></section>}
      {activeTab === "account" && <section className="space-y-5"><div><p className="client-kicker">YOUR ACCOUNT</p><h1 className="mt-2 font-display text-3xl">Account</h1><p className="mt-1 text-sm text-muted-foreground">Profile details and support.</p></div><ProfilePanel /><AccountSettingsPanel /><ClientPrivacyRequests /><div className="rounded-2xl border border-line bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Help &amp; support</h2><p className="mt-1 text-sm text-muted-foreground">FAQs, contact details and support tickets.</p></div><Button variant="outline" size="pill" onClick={() => changeTab("help")}>Open help <ArrowRight className="h-4 w-4" /></Button></div><div className="mt-4"><ClientSupportTickets /></div></div></section>}
      {activeTab === "invoices" && <InvoicesPanel projectTitles={Object.fromEntries((projects.data ?? []).map(p => [p.id, p.title]))} />}
      {activeTab === "print-orders" && <PrintOrderHistoryPanel />}
      {activeTab === "files" && <ProjectFileVault />}
      {activeTab === "profile" && <ProfilePanel />}
      {activeTab === "new" && <section><div className="mb-6"><p className="client-kicker">LET’S MAKE SOMETHING</p><h2 className="mt-2 font-display text-2xl sm:text-3xl">Start a new project</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">No payment is taken when you submit. We’ll confirm the scope, pricing and timing with you before work starts.</p></div><div className="client-form-layout"><div className="min-w-0 rounded-3xl border border-line bg-card p-5 sm:p-8"><ProjectSubmission /></div><aside className="client-next-panel hidden rounded-3xl border border-line bg-card p-6 lg:block"><p className="client-kicker">WHAT HAPPENS NEXT</p><ol className="mt-5 space-y-5">{["You send your brief","We review what you need","We confirm scope, pricing and timing with you","Work begins"].map((step, i) => <li key={step} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-xs font-semibold">{i + 1}</span><span className="pt-1 text-sm">{step}</span></li>)}</ol><p className="mt-6 border-t border-line pt-4 text-xs text-muted-foreground">Your brief is private to you and the studio.</p></aside></div></section>}
      {activeTab === "connect" && <MucheraConnectInbox {...(search.projectId ? { initialProjectId: search.projectId } : {})} {...(search.quoteId ? { initialMessage: `I’d like to request a tweak to quote reference ${search.quoteId.slice(0,8).toUpperCase()}. Please review the scope, price or timeline with me before I accept.` } : {})} />}
      {activeTab === "help" && <><section className="grid gap-5 xl:grid-cols-[1fr_0.85fr]"><div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><p className="client-kicker">WE’RE HERE TO HELP</p><h2 className="mt-2 font-display text-2xl">Talk to the studio</h2><p className="mt-2 text-sm text-muted-foreground">Not sure what to ask for? We can help you shape the brief.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{[{label:"WhatsApp",value:profile.data?.whatsapp_number || profile.data?.phone,href:profile.data?.whatsapp_number ? `https://wa.me/${profile.data.whatsapp_number.replace(/\D/g,"")}` : ""},{label:"Call the studio",value:profile.data?.phone,href:profile.data?.phone ? `tel:${profile.data.phone.replace(/\s/g,"")}` : ""},{label:"Email",value:profile.data?.email,href:profile.data?.email ? `mailto:${profile.data.email}` : ""},{label:"Studio location",value:profile.data?.location,href:""}].map(item => <div key={item.label} className="rounded-2xl border border-line bg-background p-4"><p className="text-xs text-muted-foreground">{item.label}</p>{item.href ? <a href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="mt-2 block break-words text-sm font-semibold text-[var(--admin-accent)] underline-offset-4 hover:underline">{item.value || item.label}</a> : <p className="mt-2 text-sm font-semibold">{item.value || "Contact details coming soon"}</p>}</div>)}</div><p className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className={`h-2 w-2 rounded-full ${studioIsOpen(profile.data?.hours, clock) === true ? "bg-[var(--admin-status-success)]" : "bg-[var(--admin-status-warning)]"}`} />{profile.isLoading ? "Checking studio hours…" : studioIsOpen(profile.data?.hours, clock) === true ? "Studio open now" : studioIsOpen(profile.data?.hours, clock) === false ? "Closed, we’ll reply when we open" : "Please contact us to confirm studio hours"} · {profile.data?.hours || "Hours not available"} · Nairobi time</p></div><div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><p className="client-kicker">QUICK ANSWERS</p><h2 className="mt-2 font-display text-2xl">A few things clients ask</h2><div className="mt-5 divide-y divide-line">{[["How do briefs work?","Send us what you need, the audience and any useful references. We’ll review it and confirm the next steps with you."],["When do I pay?","No payment is taken when you submit. Scope, pricing and timing are confirmed with you before work starts."],["How do I get my files?","When your project is delivered, open it from My projects and download the files shared by the studio."],["Can I request changes?","Open your project and reply to the latest studio update. We’ll review your feedback and agree the next step."]].map(([q,a]) => <details key={q} className="client-faq py-4"><summary className="cursor-pointer text-sm font-semibold">{q}</summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p></details>)}</div><Button variant="brand-outline" size="pill" className="mt-5" onClick={() => changeTab("new")}><Sparkles className="h-4 w-4" />Draft a brief with AI</Button><div className="client-ai-help mt-6 rounded-2xl border border-line p-4"><BriefAssistant /></div></div></section><ClientSupportTickets /></>}
    </div>
    </WorkspaceTabErrorBoundary>
    </div>
    </div>

    <p className="client-workspace-private-note py-8 text-center text-xs text-muted-foreground">Your workspace is private to you and the MUCHERA ORIGIN studio.</p>
  </main>;
}