import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { BriefAssistant } from "@/components/site/BriefAssistant";
import { ProjectSubmission } from "@/components/site/ProjectSubmission";
import { ProjectsList } from "@/components/site/ProjectsList";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { supabase } from "@/integrations/supabase/client";
import { studioProfileQuery } from "@/lib/studio-profile";
import { projectsQuery } from "@/lib/projects";
import { ArrowRight, CheckCircle2, CircleHelp, Clock3, FileText, FolderOpen, LogOut, Plus, Sparkles, UserRound } from "lucide-react";
import { InvoicesPanel, ProfilePanel } from "@/components/site/ClientAccountPanels";

const searchSchema = z.object({ tab: z.enum(["projects", "invoices", "profile", "new", "help"]).catch("projects") }).catch({ tab: "projects" });
export const Route = createFileRoute("/_authenticated/projects/")({
  staticData: { sitemap: false },
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  pendingComponent: () => <main className="client-workspace container-x py-8"><div className="client-welcome h-52 animate-pulse rounded-3xl border border-line bg-card" /><div className="mt-6 h-12 animate-pulse rounded-2xl bg-muted" /><div className="mt-6 grid gap-3"><div className="h-48 animate-pulse rounded-2xl border border-line bg-card" /><div className="h-48 animate-pulse rounded-2xl border border-line bg-card" /></div></main>,
  head: () => ({ ...pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Submit a private creative project brief, follow studio updates and receive your delivery."), meta: [...pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Submit a private creative project brief, follow studio updates and receive your delivery.").meta, { name: "robots", content: "noindex" }] }),
  component: ClientWorkspace,
  errorComponent: () => <section className="container-x py-16"><div className="mx-auto max-w-lg rounded-3xl border border-line bg-card p-8 text-center"><h1 className="font-display text-3xl">Your projects could not load</h1><p className="mt-3 text-sm text-muted-foreground">Please try again. Your account and submitted briefs are safe.</p><Button asChild variant="brand" className="mt-6"><Link to="/auth">Sign in again</Link></Button></div></section>,
});

const tabs = [{ id: "projects", label: "My projects", icon: FolderOpen }, { id: "invoices", label: "Invoices", icon: FileText }, { id: "profile", label: "Profile", icon: UserRound }, { id: "new", label: "New project", icon: Plus }, { id: "help", label: "Help", icon: CircleHelp }] as const;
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
  const latest = projects.data?.[0];
  const summary = latest ? latest.status === "client_review" ? `${latest.title} is ready for your review.` : latest.status === "delivered" ? `All caught up. ${latest.title} was delivered on ${new Date(latest.updated_at).toLocaleDateString("en-KE", { day:"2-digit", month:"2-digit", year:"numeric", timeZone:"Africa/Nairobi" })}.` : `${latest.title}: your project updates will appear here.` : "Your projects and studio updates will appear here.";
  const panel = useMemo(() => activeTab, [activeTab]);
  return <main className="client-workspace container-x py-6 pb-28 sm:py-10">
    <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
    <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-sm font-bold text-[var(--admin-accent)]">{(fullName || email).slice(0, 1).toUpperCase() || "U"}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{fullName || "Your account"}</span><span className="block truncate text-xs text-muted-foreground">{email}</span></span></div>
      <nav aria-label="Client space" className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-card p-1.5 lg:flex-col">
        {tabs.filter(t => t.id !== "new").map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={activeTab === id ? "page" : undefined} onClick={() => changeTab(id)} className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors ${activeTab === id ? "bg-[var(--admin-accent-soft)] font-semibold text-[var(--admin-accent)]" : "text-foreground hover:bg-muted"}`}><Icon className="h-4 w-4" />{label}</button>)}
        <button type="button" onClick={() => void supabase.auth.signOut()} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted lg:mt-1 lg:border-t lg:border-line"><LogOut className="h-4 w-4" />Sign out</button>
      </nav>
      <div className="hidden rounded-2xl bg-muted/60 p-4 lg:block"><p className="text-sm font-semibold">Need help with a project?</p><p className="mt-1 text-xs text-muted-foreground">WhatsApp {profile.data?.whatsapp_number || profile.data?.phone || "the studio"}</p></div>
      <Button variant="brand" size="pill" className="hidden lg:inline-flex" onClick={() => changeTab("new")}>Start a new project <ArrowRight className="h-4 w-4" /></Button>
    </aside>
    <div className="min-w-0">
    <div className="client-tab-panel" key={panel} role="tabpanel" id={`client-panel-${activeTab}`} aria-live="polite">
      {activeTab === "projects" && <section><h1 className="font-display text-3xl sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-muted-foreground">Track your projects, see studio updates and download finished files. {summary}</p><div className="mt-6 grid grid-cols-3 gap-3">{[{ l: "Total projects", v: projects.data?.length ?? 0, i: FolderOpen }, { l: "In progress", v: projects.data?.filter(p => p.status !== "delivered").length ?? 0, i: Clock3 }, { l: "Completed", v: projects.data?.filter(p => p.status === "delivered").length ?? 0, i: CheckCircle2 }].map(c => <div key={c.l} className="rounded-2xl border border-line bg-card p-4 text-center"><p className="flex items-center justify-center gap-1.5 font-display text-2xl"><c.i className="h-4 w-4 text-muted-foreground" />{c.v}</p><p className="mt-1 text-xs text-muted-foreground">{c.l}</p></div>)}</div><div className="mt-6"><ProjectsList /></div></section>}
      {activeTab === "invoices" && <InvoicesPanel projectTitles={Object.fromEntries((projects.data ?? []).map(p => [p.id, p.title]))} />}
      {activeTab === "profile" && <ProfilePanel />}
      {activeTab === "new" && <section><div className="mb-6"><p className="client-kicker">LET’S MAKE SOMETHING</p><h2 className="mt-2 font-display text-2xl sm:text-3xl">Start a new project</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">No payment is taken when you submit. We’ll confirm the scope, pricing and timing with you before work starts.</p></div><div className="client-form-layout"><div className="min-w-0 rounded-3xl border border-line bg-card p-5 sm:p-8"><ProjectSubmission /></div><aside className="client-next-panel hidden rounded-3xl border border-line bg-card p-6 lg:block"><p className="client-kicker">WHAT HAPPENS NEXT</p><ol className="mt-5 space-y-5">{["You send your brief","We review what you need","We confirm scope, pricing and timing with you","Work begins"].map((step, i) => <li key={step} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-xs font-semibold">{i + 1}</span><span className="pt-1 text-sm">{step}</span></li>)}</ol><p className="mt-6 border-t border-line pt-4 text-xs text-muted-foreground">Your brief is private to you and the studio.</p></aside></div></section>}
      {activeTab === "help" && <section className="grid gap-5 xl:grid-cols-[1fr_0.85fr]"><div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><p className="client-kicker">WE’RE HERE TO HELP</p><h2 className="mt-2 font-display text-2xl">Talk to the studio</h2><p className="mt-2 text-sm text-muted-foreground">Not sure what to ask for? We can help you shape the brief.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{[{label:"WhatsApp",value:profile.data?.whatsapp_number || profile.data?.phone,href:profile.data?.whatsapp_number ? `https://wa.me/${profile.data.whatsapp_number.replace(/\D/g,"")}` : ""},{label:"Call the studio",value:profile.data?.phone,href:profile.data?.phone ? `tel:${profile.data.phone.replace(/\s/g,"")}` : ""},{label:"Email",value:profile.data?.email,href:profile.data?.email ? `mailto:${profile.data.email}` : ""},{label:"Studio location",value:profile.data?.location,href:""}].map(item => <div key={item.label} className="rounded-2xl border border-line bg-background p-4"><p className="text-xs text-muted-foreground">{item.label}</p>{item.href ? <a href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="mt-2 block break-words text-sm font-semibold text-[var(--admin-accent)] underline-offset-4 hover:underline">{item.value || item.label}</a> : <p className="mt-2 text-sm font-semibold">{item.value || "Contact details coming soon"}</p>}</div>)}</div><p className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className={`h-2 w-2 rounded-full ${studioIsOpen(profile.data?.hours, clock) === true ? "bg-[var(--admin-status-success)]" : "bg-[var(--admin-status-warning)]"}`} />{profile.isLoading ? "Checking studio hours…" : studioIsOpen(profile.data?.hours, clock) === true ? "Studio open now" : studioIsOpen(profile.data?.hours, clock) === false ? "Closed, we’ll reply when we open" : "Please contact us to confirm studio hours"} · {profile.data?.hours || "Hours not available"} · Nairobi time</p></div><div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><p className="client-kicker">QUICK ANSWERS</p><h2 className="mt-2 font-display text-2xl">A few things clients ask</h2><div className="mt-5 divide-y divide-line">{[["How do briefs work?","Send us what you need, the audience and any useful references. We’ll review it and confirm the next steps with you."],["When do I pay?","No payment is taken when you submit. Scope, pricing and timing are confirmed with you before work starts."],["How do I get my files?","When your project is delivered, open it from My projects and download the files shared by the studio."],["Can I request changes?","Open your project and reply to the latest studio update. We’ll review your feedback and agree the next step."]].map(([q,a]) => <details key={q} className="client-faq py-4"><summary className="cursor-pointer text-sm font-semibold">{q}</summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p></details>)}</div><Button variant="brand-outline" size="pill" className="mt-5" onClick={() => changeTab("new")}><Sparkles className="h-4 w-4" />Draft a brief with AI</Button><div className="client-ai-help mt-6 rounded-2xl border border-line p-4"><BriefAssistant /></div></div></section>}
    </div>
    </div>
    </div>
    <p className="py-8 text-center text-xs text-muted-foreground">Your workspace is private to you and the MUCHERA ORIGIN studio.</p>
  </main>;
}