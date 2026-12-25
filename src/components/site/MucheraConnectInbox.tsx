import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarPlus, MessageCircle, PanelRight, Paperclip, Plus, Search, Video } from "lucide-react";
import { ProjectWorkroom } from "@/components/site/ProjectWorkroom";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";

type LatestMessage = { project_id: string; body: string; created_at: string; sender_id: string };

export function MucheraConnectInbox({ studio = false }: { studio?: boolean }) {
  const projects = useQuery(projectsQuery(studio));
  const rows = projects.data ?? [];
  const [latestMessages, setLatestMessages] = useState<Record<string, LatestMessage>>({});
  const projectIds = useMemo(() => rows.map(project => project.id), [rows]);

  useEffect(() => {
    if (!projectIds.length) { setLatestMessages({}); return; }
    let active = true;
    const loadLatest = async () => {
      const { data, error } = await (supabase as any).from("project_messages")
        .select("id,project_id,body,created_at,sender_id")
        .in("project_id", projectIds)
        .order("created_at", { ascending: false })
        .limit(500);
      if (!active || error) return;
      const next: Record<string, LatestMessage> = {};
      for (const message of (data ?? []) as LatestMessage[]) {
        if (!next[message.project_id]) next[message.project_id] = message;
      }
      setLatestMessages(next);\n      const user = await supabase.auth.getUser();\n      if (user.data.user) {\n        const allIds = (data ?? []).filter((m: LatestMessage) => m.sender_id !== user.data.user!.id).map((m: LatestMessage & { id?: string }) => m.id).filter(Boolean);\n        if (allIds.length) {\n          const receipts = await (supabase as any).from("project_message_reads").select("message_id").eq("reader_id", user.data.user.id).in("message_id", allIds);\n          if (!receipts.error) {\n            const seen = new Set((receipts.data ?? []).map((r: { message_id: string }) => r.message_id));\n            const counts: Record<string, number> = {};\n            for (const m of (data ?? []) as Array<LatestMessage & { id: string }>) if (m.sender_id !== user.data.user.id && !seen.has(m.id)) counts[m.project_id] = (counts[m.project_id] ?? 0) + 1;\n            setUnreadCounts(counts);\n          }\n        } else setUnreadCounts({});\n      }
    };
    void loadLatest();
    const channel = supabase.channel(`connect-inbox-${studio ? "studio" : "client"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "project_messages" }, () => { void loadLatest(); })
      .subscribe();
    const timer = window.setInterval(() => { void loadLatest(); }, 30000);
    return () => { active = false; window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [projectIds, studio]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "active" | "completed">("all");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("");
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const selected = rows.find(project => project.id === selectedId) ?? null;
  const conversationRows = [...rows].sort((a, b) => new Date(latestMessages[b.id]?.created_at ?? b.updated_at).getTime() - new Date(latestMessages[a.id]?.created_at ?? a.updated_at).getTime());
  const filtered = conversationRows.filter(project => {
    const term = search.trim().toLocaleLowerCase();
    return !term || project.title.toLocaleLowerCase().includes(term) ||
      (project.contact_name ?? "").toLocaleLowerCase().includes(term) ||
      (serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "").toLocaleLowerCase().includes(term);
  });

  useEffect(() => {
    if (selectedId && !rows.some(project => project.id === selectedId)) setSelectedId(null);
  }, [rows, selectedId]);

  return <section aria-labelledby="connect-title" className="min-w-0">
    <header className="mb-5">
      <p className="client-kicker">MUCHERA CONNECT</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="connect-title" className="font-display text-3xl sm:text-4xl">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your private conversations with Muchera Origin.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-emerald-500" />Live project chat</span>
      </div>
    </header>

    {projects.isLoading ? <div className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground" aria-busy="true">Loading your conversations…</div>
      : projects.isError ? <div role="alert" className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground">Your conversations could not load. Refresh the page and try again.</div>
      : rows.length ? <div className="grid min-h-[min(76vh,820px)] overflow-hidden rounded-[1.4rem] border border-line bg-card shadow-[0_18px_60px_-32px_rgba(0,0,0,.35)] lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className={`min-h-0 border-line lg:border-r ${selected ? "hidden lg:flex lg:flex-col" : "flex flex-col"}`} aria-label="Conversations">
          <div className="border-b border-line p-4">
            <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">All conversations</h2><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{rows.length}</span></div>
            <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-line bg-background px-3"><Search className="h-4 w-4 text-muted-foreground" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></label>\n            <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-muted/70 p-1" aria-label="Conversation filters">{(["all","unread","active","completed"] as const).map(value => <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-lg px-1 py-2 text-[10px] font-semibold capitalize transition-colors ${filter === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{value}{value === "unread" && Object.values(unreadCounts).reduce((a,b) => a+b,0) > 0 ? ` · ${Object.values(unreadCounts).reduce((a,b) => a+b,0)}` : ""}</button>)}</div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filtered.length ? filtered.map(project => {
              const active = selectedId === project.id;
              const service = serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "Studio project";
              const latest = latestMessages[project.id];
              const participant = studio ? (project.contact_name || "Client") : "Muchera Origin";
              const preview = latest?.body || "No messages yet — say hello";
              const when = latest ? (new Date(latest.created_at).toDateString() === new Date().toDateString() ? new Date(latest.created_at).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" }) : new Date(latest.created_at).toLocaleDateString("en-KE", { day: "2-digit", month: "short" })) : "";
              return <button key={project.id} type="button" onClick={() => setSelectedId(project.id)} aria-current={active ? "true" : undefined} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${active ? "border-line bg-muted/80 shadow-sm" : "border-transparent hover:bg-muted/60"}`}>
                <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted text-foreground"><MessageCircle className="h-5 w-5" />{(unreadCounts[project.id] ?? 0) > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">{unreadCounts[project.id]}</span>}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{participant}</span><span className="mt-0.5 block truncate text-xs font-medium text-foreground/80">{project.title} · {service}</span><span className={`mt-1 block truncate text-xs ${ (unreadCounts[project.id] ?? 0) > 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{latest?.sender_id === currentUserId ? "You: " : ""}{preview}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{statusLabel(project.status)}{when ? ` · ${when}` : ""}</span></span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>;
            }) : <p className="p-4 text-center text-sm text-muted-foreground">No conversations match that search.</p>}
          </div>
          {!studio && <div className="border-t border-line p-3"><Link to="/projects" search={{ tab: "new" }} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium hover:bg-muted"><Plus className="h-4 w-4" />Start a project</Link></div>}
        </aside>

        <div className={`min-w-0 min-h-0 flex-col ${selected ? "flex" : "hidden lg:flex"}`}>
          {selected ? <>
            <header className="flex min-h-[4.75rem] items-center gap-3 border-b border-line bg-card/95 px-4 py-3 sm:px-5">
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Back to conversations" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted lg:hidden"><ArrowLeft className="h-4 w-4" /></button>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><MessageCircle className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{studio ? (selected.contact_name || "Client") : "Muchera Origin"}</span><span className="block truncate text-xs text-muted-foreground">{selected.title} · {serviceCatalog.find(item => item.slug === selected.service_slug)?.name ?? "Studio project"} · {statusLabel(selected.status)}</span></span>
              <div className="ml-auto flex shrink-0 items-center gap-1"><button type="button" onClick={() => setMeetingDialogOpen(true)} aria-label="Schedule a meeting" title="Schedule a meeting" className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><CalendarPlus className="h-5 w-5" /></button><button type="button" onClick={() => setMeetingDialogOpen(true)} aria-label="Video call options" title="Video call options" className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Video className="h-5 w-5" /></button><button type="button" onClick={() => document.getElementById(`workroom-file-input-${selected.id}`)?.click()} aria-label="Attach a file" title="Attach a file" className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Paperclip className="h-5 w-5" /></button></div>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto bg-background/40 px-3 py-2 sm:px-5">
              <ProjectWorkroom key={selected.id} projectId={selected.id} studio={studio} inbox detailsOpen={detailsOpen} openMeetingDialog={meetingDialogOpen} onMeetingDialogClose={() => setMeetingDialogOpen(false)} />
            </div>
          </> : <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex"><span className="grid h-16 w-16 place-items-center rounded-full bg-muted"><MessageCircle className="h-7 w-7 text-muted-foreground" /></span><h2 className="mt-4 font-display text-xl">Your inbox is ready</h2><p className="mt-2 max-w-xs text-sm text-muted-foreground">Choose a conversation on the left. Your messages, shared files and meetings will open here.</p></div>}
        </div>
      </div> : <div className="rounded-2xl border border-dashed border-line bg-card p-8 text-center">
        <MessageCircle className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 font-semibold">No conversations yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">When you submit a project, its private Muchera Connect conversation will appear here.</p>
        <Link to="/projects" search={{ tab: "new" }} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background"><Plus className="h-4 w-4" />Start a project</Link>
      </div>}
  </section>;
}
