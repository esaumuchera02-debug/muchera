import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, MessageCircle, PanelRight, Plus, Search, Video } from "lucide-react";
import { ProjectWorkroom } from "@/components/site/ProjectWorkroom";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";
import logo from "@/assets/muchera-logo.png.asset.json";
type LatestMessage = { id: string; project_id: string; body: string; created_at: string; sender_id: string };
export function MucheraConnectInbox({ studio = false }: { studio?: boolean }) {
  const projects = useQuery(projectsQuery(studio));
  const rows = projects.data ?? [];
  const [latestMessages, setLatestMessages] = useState<Record<string, LatestMessage>>({});
  const messageProjectMapRef = useRef<Record<string, string>>({});
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [currentUserId, setCurrentUserId] = useState("");
  const projectIds = useMemo(() => rows.map(project => project.id), [rows]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "active" | "completed">("all");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [messageSearchOpen, setMessageSearchOpen] = useState(false);
  const [studioOnline, setStudioOnline] = useState(false);
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? "")); }, []);
  useEffect(() => {
    if (!projectIds.length) { setLatestMessages({}); setUnreadCounts({}); return; }
    let active = true;
    const loadLatest = async () => {
      const { data, error } = await (supabase as any).from("project_messages").select("id,project_id,body,created_at,sender_id").in("project_id", projectIds).order("created_at", { ascending: false }).limit(500);
      if (!active || error) return;
      const messages = (data ?? []) as LatestMessage[];
      const next: Record<string, LatestMessage> = {};
      const messageProjectMap: Record<string, string> = {};
      for (const message of messages) {
        messageProjectMap[message.id] = message.project_id;
        if (!next[message.project_id]) next[message.project_id] = message;
      }
      messageProjectMapRef.current = messageProjectMap;
      setLatestMessages(next);
      const user = await supabase.auth.getUser();
      if (!active || !user.data.user) return;
      setCurrentUserId(user.data.user.id);
      const incomingIds = messages.filter(message => message.sender_id !== user.data.user!.id).map(message => message.id);
      if (!incomingIds.length) { setUnreadCounts({}); return; }
      const receipts = await (supabase as any).from("project_message_reads").select("message_id").eq("reader_id", user.data.user.id).in("message_id", incomingIds);
      if (!active || receipts.error) return;
      const seen = new Set((receipts.data ?? []).map((receipt: { message_id: string }) => receipt.message_id));
      const counts: Record<string, number> = {};
      for (const message of messages) if (message.sender_id !== user.data.user.id && !seen.has(message.id)) counts[message.project_id] = (counts[message.project_id] ?? 0) + 1;
      setUnreadCounts(counts);
    };
    void loadLatest();
    const channel = supabase.channel(`connect-inbox-${studio ? "studio" : "client"}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_messages" }, ({ new: message }: { new: LatestMessage }) => {
        if (message?.project_id && projectIds.includes(message.project_id)) void loadLatest();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_message_reads" }, ({ new: receipt }: { new: { message_id?: string } }) => {
        const affectedProject = receipt?.message_id ? messageProjectMapRef.current[receipt.message_id] : undefined;
        if (affectedProject && projectIds.includes(affectedProject)) void loadLatest();
      }).subscribe();
    const timer = window.setInterval(() => { void loadLatest(); }, 30000);
    return () => { active = false; window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [projectIds, studio]);
  const selected = rows.find(project => project.id === selectedId) ?? null;
  const conversationRows = [...rows].sort((a, b) => new Date(latestMessages[b.id]?.created_at ?? b.updated_at).getTime() - new Date(latestMessages[a.id]?.created_at ?? a.updated_at).getTime());
  const filtered = conversationRows.filter(project => {
    const term = search.trim().toLocaleLowerCase();
    const matchesSearch = !term || project.title.toLocaleLowerCase().includes(term) || (project.contact_name ?? "").toLocaleLowerCase().includes(term) || (serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "").toLocaleLowerCase().includes(term);
    const status = String(project.status).toLowerCase();
    const matchesFilter = filter === "all" || (filter === "unread" && (unreadCounts[project.id] ?? 0) > 0) || (filter === "completed" && status === "delivered") || (filter === "active" && status !== "delivered");
    return matchesSearch && matchesFilter;
  });
  useEffect(() => { if (selectedId && !rows.some(project => project.id === selectedId)) setSelectedId(null); }, [rows, selectedId]);
  useEffect(() => { const close = () => setDetailsOpen(false); const presence = (event: Event) => setStudioOnline((event as CustomEvent<boolean>).detail === true); window.addEventListener("muchera-connect-close-details", close); window.addEventListener("muchera-connect-presence", presence); return () => { window.removeEventListener("muchera-connect-close-details", close); window.removeEventListener("muchera-connect-presence", presence); }; }, []);
  return <section aria-label="Muchera Connect conversations" className={`w-full max-w-full min-w-0 ${selected ? "connect-chat-open h-full px-0 pt-0" : "px-3 sm:px-5"}`}>
    
    {projects.isLoading ? <div className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground" aria-busy="true">Loading your conversations…</div> : projects.isError ? <div role="alert" className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground">Your conversations could not load. Refresh the page and try again.</div> : rows.length ? <div className={`mx-auto grid h-[calc(100dvh-4rem)] min-h-0 w-full min-w-0 max-w-screen-2xl md:h-[calc(100dvh-4.5rem)] grid-cols-1 overflow-hidden border border-line bg-card shadow-[0_18px_60px_-32px_rgba(0,0,0,.25)] sm:rounded-[1.4rem] lg:grid-cols-[15rem_minmax(0,1fr)]`}>
      <aside className={`min-h-0 min-w-0 border-line lg:border-r ${selected ? "hidden lg:flex lg:flex-col" : "flex flex-col"}`} aria-label="Conversations">
        <div className="border-b border-line p-4"><div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2.5"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white p-1"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain" /></span><span className="min-w-0"><span className="block text-[9px] font-bold tracking-[.18em] text-teal-700">MUCHERA ORIGIN</span><h2 className="truncate text-sm font-semibold">Connect</h2></span></div><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{rows.length}</span></div>
          <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-line bg-background px-3"><Search className="h-4 w-4 text-muted-foreground" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></label>
          <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-muted/70 p-1" aria-label="Conversation filters">{(["all","unread","active","completed"] as const).map(value => <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-lg px-1 py-2 text-[10px] font-semibold capitalize ${filter === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{value === "active" ? "In progress" : value === "all" ? "All" : value === "unread" ? "Unread" : "Completed"}{value === "unread" && Object.values(unreadCounts).some(Boolean) ? ` · ${Object.values(unreadCounts).reduce((sum,count)=>sum+count,0)}` : ""}</button>)}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">{filtered.length ? filtered.map(project => {
          const active = selectedId === project.id, service = serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "Studio project", latest = latestMessages[project.id], unread = unreadCounts[project.id] ?? 0;
          const participant = studio ? (project.contact_name || "Client") : "Muchera Origin", preview = latest?.body || "No messages yet — say hello";
          const when = latest ? (new Date(latest.created_at).toDateString() === new Date().toDateString() ? new Date(latest.created_at).toLocaleTimeString("en-KE",{hour:"2-digit",minute:"2-digit"}) : new Date(latest.created_at).toLocaleDateString("en-KE",{day:"2-digit",month:"short"})) : "";
          return <button key={project.id} type="button" onClick={() => {setSelectedId(project.id);setDetailsOpen(false);}} aria-current={active ? "true" : undefined} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${active ? "border-line bg-muted/80 shadow-sm" : "border-transparent hover:bg-muted/60"}`}>
            {!studio ? <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white p-1"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain" />{unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white">{unread}</span>}</span> : <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted"><MessageCircle className="h-5 w-5" />{unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">{unread}</span>}</span>}
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{participant}</span><span className="mt-0.5 block truncate text-xs font-medium">{project.title} · {service}</span><span className={`mt-1 block truncate text-xs ${unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{latest?.sender_id === currentUserId ? "You: " : ""}{preview}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{statusLabel(project.status)}{when ? ` · ${when}` : ""}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>;
        }) : <p className="p-4 text-center text-sm text-muted-foreground">No conversations match this filter.</p>}</div>
        {!studio && <div className="border-t border-line p-3"><Link to="/projects" search={{tab:"new"}} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium hover:bg-muted"><Plus className="h-4 w-4"/>Start a project</Link></div>}
      </aside>
      <div className={`min-w-0 min-h-0 h-full flex-col ${selected ? "flex" : "hidden lg:flex"}`}>{selected ? <>
        <header className="relative z-10 flex min-h-14 shrink-0 items-center gap-1.5 border-b border-line bg-card/95 px-2 py-1.5 backdrop-blur-xl sm:min-h-[4.25rem] sm:gap-3 sm:px-4">
          <button type="button" onClick={()=>setSelectedId(null)} aria-label="Back to conversations" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted"><ArrowLeft className="h-4 w-4"/></button>
          {!studio ? <span className="relative grid h-10 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white p-1"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain"/><span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card ${studioOnline ? "bg-teal-600" : "bg-muted-foreground/40"}`} /></span> : <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><MessageCircle className="h-4 w-4"/><span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card ${studioOnline ? "bg-emerald-500" : "bg-muted-foreground/40"}`} /></span>}
          <span className="min-w-0 flex-1"><span className="block text-[9px] font-bold tracking-[.16em] text-teal-700">MUCHERA CONNECT</span><span className="block truncate text-sm font-semibold">{studio ? (selected.contact_name || "Client") : "Muchera Origin"}</span><span className="block truncate text-[11px] text-muted-foreground">{studioOnline ? "Online" : "Offline"} · {selected.title}</span></span>
          <div className="ml-auto flex shrink-0 items-center gap-0.5"><button type="button" onClick={()=>setMessageSearchOpen(value=>!value)} aria-label={messageSearchOpen ? "Hide message search" : "Search messages"} aria-pressed={messageSearchOpen} title="Search messages" className={`grid h-9 w-9 place-items-center rounded-lg hover:bg-muted ${messageSearchOpen ? "text-foreground" : "text-muted-foreground"}`}><Search className="h-4 w-4"/></button><button type="button" onClick={()=>setMeetingDialogOpen(true)} aria-label="Video meetings" title="Video meetings" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><Video className="h-4 w-4"/></button><button type="button" onClick={()=>setDetailsOpen(v=>!v)} aria-label="Toggle project details" title="Project details" aria-pressed={detailsOpen} className={`grid h-9 w-9 place-items-center rounded-lg hover:bg-muted ${detailsOpen ? "text-foreground" : "text-muted-foreground"}`}><PanelRight className="h-4 w-4"/></button></div>
        </header>
        <div className="flex min-h-0 min-w-0 flex-1 bg-background/40 p-0"><ProjectWorkroom key={selected.id} projectId={selected.id} studio={studio} inbox projectTitle={selected.title} projectReference={selected.id} serviceName={serviceCatalog.find(item=>item.slug===selected.service_slug)?.name ?? "Studio project"} projectStatus={statusLabel(selected.status)} participantName={studio ? (selected.contact_name || "Client") : "Muchera Origin"} {...(studio && selected.contact_email ? { participantEmail: selected.contact_email } : {})} {...(selected.payment_preference ? { paymentPreference: selected.payment_preference } : {})} serviceSlug={selected.service_slug} detailsOpen={detailsOpen} searchOpen={messageSearchOpen} onCloseSearch={()=>setMessageSearchOpen(false)} openMeetingDialog={meetingDialogOpen} onMeetingDialogClose={()=>setMeetingDialogOpen(false)}/></div>
      </> : <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex"><span className="grid h-16 w-16 place-items-center rounded-full bg-muted"><MessageCircle className="h-7 w-7 text-muted-foreground"/></span><h2 className="mt-4 font-display text-xl">Your inbox is ready</h2><p className="mt-2 max-w-xs text-sm text-muted-foreground">Choose a conversation on the left. Your messages, shared files and meetings will open here.</p></div>}</div>
    </div> : <div className="mx-auto max-w-xl rounded-3xl border border-line bg-card p-8 text-center shadow-[0_18px_60px_-32px_rgba(0,0,0,.22)] sm:p-10"><span className="mx-auto grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border border-line bg-white p-2"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain"/></span><p className="mt-5 text-[10px] font-bold tracking-[.2em] text-teal-700">MUCHERA ORIGIN · PRIVATE WORKROOM</p><h2 className="mt-2 font-display text-2xl font-semibold">Your work, one conversation.</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Muchera Connect keeps project messages, shared files, feedback and meeting details together in one private space.</p><Link to="/projects" search={{tab:"new"}} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background"><Plus className="h-4 w-4"/>Start a project</Link></div>}
  </section>;
}