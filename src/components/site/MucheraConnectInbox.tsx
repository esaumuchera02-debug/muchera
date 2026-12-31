import { useEffect, useMemo, useRef, useState } from "react";
import { useAccountPresence } from "@/lib/account-presence";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Archive, ArchiveRestore, ArrowLeft, ArrowRight, Bell, BellOff, MessageCircle, MoreHorizontal, PanelRight, Pin, Plus, Search, Star, Video, Volume2, VolumeX } from "lucide-react";
import { ProjectWorkroom } from "@/components/site/ProjectWorkroom";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";
import { isProjectMessageNewer } from "@/lib/project-message-order";
import logo from "@/assets/muchera-logo.png.asset.json";
type LatestMessage = { id: string; project_id: string; body: string; created_at: string; sender_id: string };
type InboxPreference = { project_id: string; user_id: string; is_favorite: boolean; is_archived: boolean; is_muted: boolean; is_pinned: boolean };
export function MucheraConnectInbox({ studio = false, initialProjectId, initialMessage }: { studio?: boolean; initialProjectId?: string; initialMessage?: string }) {
  const projects = useQuery(projectsQuery(studio));
  const rows = projects.data ?? [];
  const [latestMessages, setLatestMessages] = useState<Record<string, LatestMessage>>({});
  const messageProjectMapRef = useRef<Record<string, string>>({});
  const unreadMessageIdsRef = useRef<Set<string>>(new Set());
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [inboxPreferences, setInboxPreferences] = useState<Record<string, InboxPreference>>({});
  const inboxPreferencesRef = useRef<Record<string, InboxPreference>>({});
  const [preferenceReloadKey, setPreferenceReloadKey] = useState(0);
  const [preferenceBusy, setPreferenceBusy] = useState<Set<string>>(() => new Set());
  const [openPreferenceMenuId, setOpenPreferenceMenuId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const projectIds = useMemo(() => rows.map(project => project.id), [rows]);
  const projectIdsKey = projectIds.join("|");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [closingChat, setClosingChat] = useState(false);
  const closeChatTimerRef = useRef<number | null>(null);
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "active" | "completed" | "starred" | "archived">("all");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTarget, setDetailsTarget] = useState<string | null>(null);
  const [messageSearchOpen, setMessageSearchOpen] = useState(false);
  const accountPresence = useAccountPresence();
  const [chatSoundsEnabled, setChatSoundsEnabled] = useState(true);
  const [inboxError, setInboxError] = useState("");
  const [inboxRefreshing, setInboxRefreshing] = useState(false);
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? "")); }, []);
  useEffect(() => { inboxPreferencesRef.current = inboxPreferences; }, [inboxPreferences]);
  useEffect(() => { if (!initialProjectId || !projectIdsKey.split("|").includes(initialProjectId)) return; setClosingChat(false); setSelectedId(initialProjectId); setDetailsOpen(false); }, [initialProjectId, projectIdsKey]);
  useEffect(() => {
    const ids = projectIdsKey ? projectIdsKey.split("|") : [];
    if (!currentUserId || !ids.length) { setInboxPreferences({}); return; }
    let active = true;
    const load = async () => {
      const { data, error } = await (supabase as any).from("project_inbox_preferences")
        .select("project_id,user_id,is_favorite,is_archived,is_muted,is_pinned").eq("user_id", currentUserId).in("project_id", ids);
      if (!active) return;
      if (error) { setInboxError("Inbox preferences could not be loaded. Please refresh and try again."); return; }
      const next: Record<string, InboxPreference> = {};
      for (const row of (data ?? []) as InboxPreference[]) next[row.project_id] = row;
      setInboxPreferences(next);
      setInboxError("");
    };
    void load();
    const channel = supabase.channel(`connect-inbox-preferences-${currentUserId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "project_inbox_preferences", filter: `user_id=eq.${currentUserId}` }, () => { void load(); })
      .subscribe();
    return () => { active = false; void supabase.removeChannel(channel); };
  }, [currentUserId, projectIdsKey, preferenceReloadKey]);
  async function toggleInboxPreference(projectId: string, field: "is_favorite" | "is_archived" | "is_muted" | "is_pinned") {
    if (!currentUserId || preferenceBusy.has(`${projectId}:${field}`)) return;
    const key = `${projectId}:${field}`;
    const previous = inboxPreferencesRef.current[projectId] ?? { project_id: projectId, user_id: currentUserId, is_favorite: false, is_archived: false, is_muted: false, is_pinned: false };
    const nextValue = !previous[field];
    const next = { ...previous, [field]: nextValue };
    setPreferenceBusy(current => new Set(current).add(key));
    setInboxPreferences(current => ({ ...current, [projectId]: next }));
    // Upsert only the changed column. Sending the whole stale row can overwrite
    // another preference when a user toggles two controls quickly.
    const { error } = await (supabase as any).from("project_inbox_preferences").upsert(
      { user_id: currentUserId, project_id: projectId, [field]: nextValue },
      { onConflict: "user_id,project_id" },
    );
    if (error) {
      console.error("[Muchera Connect] Could not save inbox preference.", error);
      setInboxPreferences(current => ({ ...current, [projectId]: previous }));
      setInboxError("That conversation preference could not be saved. Please try again.");
    }
    setPreferenceBusy(current => { const updated = new Set(current); updated.delete(key); return updated; });
  }
  useEffect(() => { const receive = (event: Event) => setChatSoundsEnabled((event as CustomEvent<{ enabled?: boolean }>).detail?.enabled !== false); window.addEventListener("muchera-connect-sounds-state", receive); return () => window.removeEventListener("muchera-connect-sounds-state", receive); }, []);
  useEffect(() => {
    const activeProjectIds = projectIdsKey ? projectIdsKey.split("|") : [];
    if (!activeProjectIds.length) {
      setLatestMessages({});
      setUnreadCounts({});
      setInboxError("");
      return;
    }
    if (!currentUserId) return;
    let active = true;
    let loadingLatest = false;
    let refreshQueued = false;
    const loadLatest = async () => {
      if (loadingLatest) {
        // Keep the newest realtime event: a refresh already in flight must not
        // swallow message/read-receipt updates that arrive before it completes.
        refreshQueued = true;
        return;
      }
      loadingLatest = true;
      setInboxRefreshing(true);
      try {
        // Independent project queries prevent a busy conversation consuming a
        // shared row cap and hiding previews or unread badges in quieter chats.
        const results = await Promise.all(activeProjectIds.map(async projectId => {
          const latestResult = await (supabase as any).from("project_messages").select("id,project_id,body,created_at,sender_id").eq("project_id", projectId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1);
          if (latestResult.error) throw latestResult.error;
          const incoming: LatestMessage[] = [];
          for (let offset = 0; ; offset += 1000) {
            const pageResult = await (supabase as any).from("project_messages")
              .select("id,project_id,body,created_at,sender_id").eq("project_id", projectId)
              .neq("sender_id", currentUserId).order("created_at", { ascending: true }).range(offset, offset + 999);
            if (pageResult.error) throw pageResult.error;
            const page = (pageResult.data ?? []) as LatestMessage[];
            incoming.push(...page);
            if (page.length < 1000) break;
          }
          const readIds = new Set<string>();
          for (let offset = 0; offset < incoming.length; offset += 500) {
            const batch = incoming.slice(offset, offset + 500);
            const receipts = await (supabase as any).from("project_message_reads").select("message_id")
              .eq("reader_id", currentUserId).in("message_id", batch.map(message => message.id));
            if (receipts.error) throw receipts.error;
            for (const receipt of receipts.data ?? []) readIds.add(receipt.message_id);
          }
          const unreadMessages = incoming.filter(message => !readIds.has(message.id));
          return { projectId, latest: ((latestResult.data ?? [])[0] ?? null) as LatestMessage | null, incoming, unreadMessages, unread: unreadMessages.length };
        }));
        if (!active) return;
        const nextLatest: Record<string, LatestMessage> = {};
        const nextUnread: Record<string, number> = {};
        const nextMessageProjectMap: Record<string, string> = {};
        const nextUnreadMessageIds = new Set<string>();
        for (const result of results) {
          if (result.latest) nextLatest[result.projectId] = result.latest;
          for (const message of result.incoming) nextMessageProjectMap[message.id] = result.projectId;
          for (const message of result.unreadMessages) nextUnreadMessageIds.add(message.id);
          if (result.unread) nextUnread[result.projectId] = result.unread;
        }
        messageProjectMapRef.current = nextMessageProjectMap;
        unreadMessageIdsRef.current = nextUnreadMessageIds;
        setLatestMessages(nextLatest);
        setUnreadCounts(nextUnread);
        setInboxError("");
      } catch {
        if (active) setInboxError("Inbox messages or unread counts could not be refreshed. Check your connection and retry.");
      } finally {
        loadingLatest = false;
        if (active) setInboxRefreshing(false);
        if (active && refreshQueued) {
          refreshQueued = false;
          window.setTimeout(() => { if (active) void loadLatest(); }, 0);
        }
      }
    };
    void loadLatest();
    const onMessageUpdate = (event: Event) => {
      const message = (event as CustomEvent<LatestMessage>).detail;
      if (!message?.id || !message.project_id || !activeProjectIds.includes(message.project_id)) return;
      setLatestMessages(current => {
        const existing = current[message.project_id];
        if (existing && !isProjectMessageNewer(message, existing)) return current;
        return { ...current, [message.project_id]: message };
      });
      if (message.sender_id !== currentUserId && !messageProjectMapRef.current[message.id]) {
        messageProjectMapRef.current[message.id] = message.project_id;
        unreadMessageIdsRef.current.add(message.id);
        setUnreadCounts(current => ({ ...current, [message.project_id]: (current[message.project_id] ?? 0) + 1 }));
      } else {
        messageProjectMapRef.current[message.id] = message.project_id;
      }
      // Keep normal message delivery local. If a recovery snapshot is already
      // running, reconcile once after it completes to avoid stale overwrites.
      if (loadingLatest) refreshQueued = true;
    };
    const onMessageRead = (event: Event) => {
      const detail = (event as CustomEvent<{ project_id?: string; message_id?: string }>).detail;
      if (!detail?.project_id || !detail.message_id || !activeProjectIds.includes(detail.project_id)) return;
      if (!unreadMessageIdsRef.current.delete(detail.message_id)) return;
      setUnreadCounts(current => ({ ...current, [detail.project_id!]: Math.max(0, (current[detail.project_id!] ?? 0) - 1) }));
      if (loadingLatest) refreshQueued = true;
    };
    window.addEventListener("muchera-connect-message-updated", onMessageUpdate);
    window.addEventListener("muchera-connect-message-read", onMessageRead);
    let inboxHasConnected = false;
    const channel = supabase.channel(`connect-inbox-${studio ? "studio" : "client"}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_messages" }, ({ new: message }: { new: LatestMessage }) => {
        if (!message?.id || !message.project_id || !activeProjectIds.includes(message.project_id)) return;
        // The inbox subscription is the shared live source for both the preview
        // and the selected workroom. Forward the full realtime row immediately.
        window.dispatchEvent(new CustomEvent("muchera-connect-message-updated", { detail: message }));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_message_reads" }, ({ new: receipt }: { new: { message_id?: string } }) => {
        const affectedProject = receipt?.message_id ? messageProjectMapRef.current[receipt.message_id] : undefined;
        if (!affectedProject || !activeProjectIds.includes(affectedProject)) {
          if (loadingLatest) refreshQueued = true;
          return;
        }
        if (!unreadMessageIdsRef.current.delete(receipt.message_id!)) return;
        setUnreadCounts(current => ({ ...current, [affectedProject]: Math.max(0, (current[affectedProject] ?? 0) - 1) }));
      }).subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          if (inboxHasConnected) void loadLatest();
          inboxHasConnected = true;
        }
      });
    const retry = () => { void loadLatest(); };
    window.addEventListener("muchera-connect-retry-inbox", retry);
    const onVisibility = () => { if (document.visibilityState === "visible") void loadLatest(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { active = false; window.removeEventListener("muchera-connect-retry-inbox", retry); window.removeEventListener("muchera-connect-message-updated", onMessageUpdate); window.removeEventListener("muchera-connect-message-read", onMessageRead); document.removeEventListener("visibilitychange", onVisibility); void supabase.removeChannel(channel); };
  }, [projectIdsKey, studio, currentUserId]);
  const selected = rows.find(project => project.id === selectedId) ?? null;
  function closeSelectedChat() {
    setClosingChat(true);
    if (closeChatTimerRef.current !== null) window.clearTimeout(closeChatTimerRef.current);
    closeChatTimerRef.current = window.setTimeout(() => { setSelectedId(null); setClosingChat(false); closeChatTimerRef.current = null; }, 190);
  }
  useEffect(() => () => { if (closeChatTimerRef.current !== null) window.clearTimeout(closeChatTimerRef.current); }, []);
  const selectedParticipantOnline = selected ? (studio ? accountPresence[selected.user_id]?.user_id === selected.user_id : Object.values(accountPresence).some(member => member.studio)) : false;
  const conversationRows = [...rows].sort((a, b) => {
    const pinnedDifference = Number(inboxPreferences[b.id]?.is_pinned === true) - Number(inboxPreferences[a.id]?.is_pinned === true);
    if (pinnedDifference !== 0) return pinnedDifference;
    return new Date(latestMessages[b.id]?.created_at ?? b.updated_at).getTime() - new Date(latestMessages[a.id]?.created_at ?? a.updated_at).getTime();
  });
  const filtered = conversationRows.filter(project => {
    const term = search.trim().toLocaleLowerCase();
    const matchesSearch = !term || project.title.toLocaleLowerCase().includes(term) || (project.contact_name ?? "").toLocaleLowerCase().includes(term) || (serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "").toLocaleLowerCase().includes(term);
    const status = String(project.status).toLowerCase();
    const preference = inboxPreferences[project.id];
    const archived = preference?.is_archived === true;
    const favorite = preference?.is_favorite === true;
    const matchesFilter = filter === "all" ? !archived : filter === "archived" ? archived : filter === "starred" ? favorite && !archived : filter === "unread" ? (unreadCounts[project.id] ?? 0) > 0 && !archived : filter === "completed" ? status === "delivered" && !archived : status !== "delivered" && !archived;
    return matchesSearch && matchesFilter;
  });
  useEffect(() => { if (selectedId && !rows.some(project => project.id === selectedId)) setSelectedId(null); }, [rows, selectedId]);
  useEffect(() => {
    const close = () => { setDetailsOpen(false); setDetailsTarget(null); };
    const open = (event: Event) => { setDetailsTarget((event as CustomEvent<{ target?: string }>).detail?.target ?? null); setDetailsOpen(true); };
    window.addEventListener("muchera-connect-close-details", close);
    window.addEventListener("muchera-connect-open-details", open);
    return () => { window.removeEventListener("muchera-connect-close-details", close); window.removeEventListener("muchera-connect-open-details", open); };
  }, []);
  useEffect(() => {
    if (!detailsOpen || !detailsTarget) return;
    const frame = window.requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>('[aria-label="Project details"]');
      panel?.querySelector<HTMLElement>(`#${CSS.escape(detailsTarget)}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setDetailsTarget(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [detailsOpen, detailsTarget]);
  return <section aria-label="Muchera Connect conversations" className={`w-full max-w-full min-w-0 ${selected ? "connect-chat-open flex h-full min-h-0 flex-1 flex-col px-0 pt-0" : "px-3 sm:px-5"}`}>
    
    {inboxError && <div role="alert" className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"><span>{inboxError}</span><button type="button" className="shrink-0 font-semibold underline" onClick={() => { setInboxError(""); setPreferenceReloadKey(value => value + 1); window.dispatchEvent(new Event("muchera-connect-retry-inbox")); }}>Retry</button></div>}{inboxRefreshing && <span className="sr-only" aria-live="polite">Refreshing inbox</span>}{projects.isLoading ? <div className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground" aria-busy="true">Loading your conversations…</div> : projects.isError ? <div role="alert" className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground">Your conversations could not load. Refresh the page and try again.</div> : rows.length ? <div className={`mx-auto grid h-full min-h-0 w-full min-w-0 max-w-[1800px] grid-rows-[minmax(0,1fr)] md:h-[calc(100dvh-7rem)] grid-cols-1 overflow-hidden border border-line bg-card shadow-[0_18px_60px_-32px_rgba(0,0,0,.25)] sm:rounded-[1.4rem] lg:grid-cols-[22rem_minmax(0,1fr)]`}>
      <aside className={`min-h-0 min-w-0 border-line lg:border-r ${selected ? "hidden lg:flex lg:flex-col" : "flex flex-col"}`} aria-label="Conversations">
        <div className="border-b border-line p-4"><div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2.5"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white p-1"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain" /></span><span className="min-w-0"><span className="block text-[9px] font-bold tracking-[.18em] text-teal-700">MUCHERA ORIGIN</span><h2 className="truncate text-sm font-semibold">Connect</h2></span></div><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{rows.length}</span></div>
          <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-line bg-background px-3"><Search className="h-4 w-4 text-muted-foreground" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></label>
          <div className="mt-3 flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl bg-muted/70 p-1.5 overscroll-x-contain" aria-label="Conversation filters">{(["all","unread","active","completed","starred","archived"] as const).map(value => <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`min-h-9 shrink-0 rounded-lg px-3 py-2 text-center text-[11px] font-semibold capitalize whitespace-nowrap ${filter === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{value === "active" ? "In progress" : value === "all" ? "All" : value === "unread" ? "Unread" : value === "starred" ? "Starred" : value === "archived" ? "Archived" : "Completed"}{value === "unread" && Object.values(unreadCounts).some(Boolean) ? ` · ${Object.values(unreadCounts).reduce((sum,count)=>sum+count,0)}` : ""}</button>)}</div>
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2.5">{filtered.length ? filtered.map(project => {
          const active = selectedId === project.id, service = serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "Studio project", latest = latestMessages[project.id], unread = unreadCounts[project.id] ?? 0;
          const participant = studio ? (project.contact_name || "Client") : "Muchera Origin", preview = latest?.body || "No messages yet — say hello";
          const when = latest ? (new Date(latest.created_at).toDateString() === new Date().toDateString() ? new Date(latest.created_at).toLocaleTimeString("en-KE",{hour:"2-digit",minute:"2-digit"}) : new Date(latest.created_at).toLocaleDateString("en-KE",{day:"2-digit",month:"short"})) : "";
          return <div key={project.id} className={`group relative flex w-full items-center gap-1.5 rounded-xl border p-2 ${active ? "border-line bg-muted/80 shadow-sm" : "border-transparent hover:bg-muted/60"}`}>
            <button type="button" onClick={() => {setClosingChat(false);setSelectedId(project.id);setDetailsOpen(false);}} aria-current={active ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left">
              {!studio ? <span className="relative z-0 grid h-11 w-11 shrink-0 place-items-center overflow-visible rounded-xl border border-line bg-white p-1"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain" />{unread > 0 && <span className="absolute right-0 top-0 z-10 grid h-5 min-w-5 -translate-y-1/3 translate-x-1/3 place-items-center rounded-full border-2 border-card bg-teal-700 px-1 text-[10px] font-bold text-white shadow-sm">{unread}</span>}</span> : <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted"><MessageCircle className="h-5 w-5" />{unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">{unread}</span>}</span>}
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{participant}</span><span className="mt-0.5 block truncate text-xs font-medium">{project.title} · {service}</span><span className={`mt-1 block truncate text-xs ${unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{latest?.sender_id === currentUserId ? "You: " : ""}{preview}</span><span className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground"><span className="truncate">{statusLabel(project.status)}{when ? ` · ${when}` : ""}</span>{inboxPreferences[project.id]?.is_pinned && <Pin className="h-3 w-3 shrink-0" fill="currentColor" aria-label="Pinned conversation"/>}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
            <div className="relative shrink-0"><button type="button" onClick={() => setOpenPreferenceMenuId(current => current === project.id ? null : project.id)} aria-label="Conversation options" aria-expanded={openPreferenceMenuId === project.id} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted"><MoreHorizontal className="h-4 w-4"/></button>{openPreferenceMenuId === project.id && <div role="menu" aria-label="Conversation options" className="absolute right-0 top-full z-40 mt-1 flex min-w-40 flex-col rounded-xl border border-line bg-card p-1.5 shadow-xl"><button type="button" role="menuitem" disabled={preferenceBusy.has(`${project.id}:is_pinned`)} onClick={() => { void toggleInboxPreference(project.id,"is_pinned"); setOpenPreferenceMenuId(null); }} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium hover:bg-muted"><Pin className="h-3.5 w-3.5"/>{inboxPreferences[project.id]?.is_pinned ? "Unpin chat" : "Pin chat"}</button><button type="button" role="menuitem" disabled={preferenceBusy.has(`${project.id}:is_favorite`)} onClick={() => { void toggleInboxPreference(project.id,"is_favorite"); setOpenPreferenceMenuId(null); }} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium hover:bg-muted"><Star className="h-3.5 w-3.5"/>{inboxPreferences[project.id]?.is_favorite ? "Remove star" : "Star chat"}</button><button type="button" role="menuitem" disabled={preferenceBusy.has(`${project.id}:is_archived`)} onClick={() => { void toggleInboxPreference(project.id,"is_archived"); setOpenPreferenceMenuId(null); }} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium hover:bg-muted">{inboxPreferences[project.id]?.is_archived ? <ArchiveRestore className="h-3.5 w-3.5"/> : <Archive className="h-3.5 w-3.5"/>}{inboxPreferences[project.id]?.is_archived ? "Restore chat" : "Archive chat"}</button><button type="button" role="menuitem" disabled={preferenceBusy.has(`${project.id}:is_muted`)} onClick={() => { void toggleInboxPreference(project.id,"is_muted"); setOpenPreferenceMenuId(null); }} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium hover:bg-muted">{inboxPreferences[project.id]?.is_muted ? <BellOff className="h-3.5 w-3.5"/> : <Bell className="h-3.5 w-3.5"/>}{inboxPreferences[project.id]?.is_muted ? "Unmute alerts" : "Mute alerts"}</button></div>}</div>
          </div>;
        }) : <p className="p-4 text-center text-sm text-muted-foreground">No conversations match this filter.</p>}</div>
        {!studio && <div className="border-t border-line p-3"><Link to="/projects" search={{tab:"new"}} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium hover:bg-muted"><Plus className="h-4 w-4"/>Start a project</Link></div>}
      </aside>
      <div className={`min-w-0 min-h-0 h-full flex-col ${selected ? (closingChat ? "connect-chat-screen-exit flex flex-1" : "connect-chat-screen-enter flex flex-1") : "hidden lg:flex"}`}>{selected ? <>
        <header className="relative z-10 flex min-h-14 shrink-0 items-center gap-1.5 border-b border-line bg-card/95 px-2 py-1.5 backdrop-blur-xl sm:min-h-[4.25rem] sm:gap-3 sm:px-4">
          <button type="button" onClick={closeSelectedChat} aria-label="Back to conversations" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted"><ArrowLeft className="h-4 w-4"/></button>
          {!studio ? <span className="relative grid h-10 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white p-1"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain"/><span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-[2.5px] border-card ${selectedParticipantOnline ? "bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,.16)]" : "bg-slate-400"}`}>{selectedParticipantOnline && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70" />}</span></span> : <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><MessageCircle className="h-4 w-4"/><span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-[2.5px] border-card ${selectedParticipantOnline ? "bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,.16)]" : "bg-slate-400"}`}>{selectedParticipantOnline && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70" />}</span></span>}
          <span className="min-w-0 flex-1"><span className="block text-[9px] font-bold tracking-[.16em] text-teal-700">MUCHERA CONNECT</span><span className="block truncate text-sm font-semibold">{studio ? (selected.contact_name || "Client") : "Muchera Origin"}</span><span className="mt-0.5 flex min-w-0 items-center gap-1.5"><span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${selectedParticipantOnline ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"}`}><span className={`h-1.5 w-1.5 rounded-full ${selectedParticipantOnline ? "bg-emerald-500" : "bg-slate-400"}`} />{selectedParticipantOnline ? "Online now" : "Offline"}</span><span className="min-w-0 truncate text-[11px] text-muted-foreground">{selected.title}</span></span></span>
          <div className="ml-auto flex shrink-0 items-center gap-0.5"><button type="button" onClick={() => window.dispatchEvent(new Event("muchera-connect-toggle-sounds"))} aria-label={chatSoundsEnabled ? "Turn chat sounds off" : "Turn chat sounds on"} title={chatSoundsEnabled ? "Chat sounds on" : "Chat sounds off"} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted">{chatSoundsEnabled ? <Volume2 className="h-4 w-4"/> : <VolumeX className="h-4 w-4"/>}</button><button type="button" onClick={()=>setMessageSearchOpen(value=>!value)} aria-label={messageSearchOpen ? "Hide message search" : "Search messages"} aria-pressed={messageSearchOpen} title="Search messages" className={`grid h-9 w-9 place-items-center rounded-lg hover:bg-muted ${messageSearchOpen ? "text-foreground" : "text-muted-foreground"}`}><Search className="h-4 w-4"/></button><button type="button" onClick={()=>setMeetingDialogOpen(true)} aria-label="Video meetings" title="Video meetings" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><Video className="h-4 w-4"/></button><button type="button" onClick={()=>setDetailsOpen(v=>!v)} aria-label="Toggle project details" title="Project details" aria-pressed={detailsOpen} className={`grid h-9 w-9 place-items-center rounded-lg hover:bg-muted ${detailsOpen ? "text-foreground" : "text-muted-foreground"}`}><PanelRight className="h-4 w-4"/></button></div>
        </header>
        <div className="flex h-full min-h-0 min-w-0 flex-1 bg-background/40 p-0"><ProjectWorkroom key={selected.id} projectId={selected.id} studio={studio} inbox projectTitle={selected.title} projectReference={selected.id} serviceName={serviceCatalog.find(item=>item.slug===selected.service_slug)?.name ?? "Studio project"} projectStatus={statusLabel(selected.status)} participantName={studio ? (selected.contact_name || "Client") : "Muchera Origin"} {...(studio && selected.contact_email ? { participantEmail: selected.contact_email } : {})} {...(selected.payment_preference ? { paymentPreference: selected.payment_preference } : {})} serviceSlug={selected.service_slug} {...(initialMessage ? { initialMessage } : {})} detailsOpen={detailsOpen} searchOpen={messageSearchOpen} onCloseSearch={()=>setMessageSearchOpen(false)} openMeetingDialog={meetingDialogOpen} onMeetingDialogClose={()=>setMeetingDialogOpen(false)}/></div>
      </> : <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex"><span className="grid h-16 w-16 place-items-center rounded-full bg-muted"><MessageCircle className="h-7 w-7 text-muted-foreground"/></span><h2 className="mt-4 font-display text-xl">Your inbox is ready</h2><p className="mt-2 max-w-xs text-sm text-muted-foreground">Choose a conversation on the left. Your messages, shared files and meetings will open here.</p></div>}</div>
    </div> : <div className="mx-auto max-w-xl rounded-3xl border border-line bg-card p-8 text-center shadow-[0_18px_60px_-32px_rgba(0,0,0,.22)] sm:p-10"><span className="mx-auto grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border border-line bg-white p-2"><img src={logo.url} alt="Muchera Origin" className="h-full w-full object-contain"/></span><p className="mt-5 text-[10px] font-bold tracking-[.2em] text-teal-700">MUCHERA ORIGIN · PRIVATE WORKROOM</p><h2 className="mt-2 font-display text-2xl font-semibold">Your work, one conversation.</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Muchera Connect keeps project messages, shared files, feedback and meeting details together in one private space.</p><Link to="/projects" search={{tab:"new"}} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background"><Plus className="h-4 w-4"/>Start a project</Link></div>}
  </section>;
}