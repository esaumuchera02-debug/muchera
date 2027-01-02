import { PRIVATE_LINK_REFRESH_MS, PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { createZoomProjectMeeting } from "@/lib/project-meetings.functions";
import { sendProjectMessage, notifyProjectMessage, updateProject } from "@/lib/projects.functions";
import { projectQuery, projectStatuses, projectStatusLabels, projectUpdateInput, deliveryFiles } from "@/lib/projects";
import { paymentStageSchema } from "@/lib/creative-payments";
import { serviceCatalog } from "@/lib/service-catalog";
import { canEditProjectMessage } from "@/lib/project-message-edit";
import { recallChat, rememberChat } from "@/lib/chat-cache";
import { ProjectQuotes } from "@/components/site/ProjectQuotes";
import { ProjectPayments } from "@/components/site/ProjectPayments";
import { ProjectArtworkReview } from "@/components/site/ProjectArtworkReview";
import { ProjectActivityTimeline } from "@/components/site/ProjectActivityTimeline";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowRight, CalendarDays, FileUp, MessageCircle, Mic, MoreHorizontal, Paperclip, Pin, Plus, Reply, Search, Send, SmilePlus, Square, Video, Volume2, VolumeX, X, Zap } from "lucide-react";

type Message = { id: string; project_id: string; sender_id: string; body: string; created_at: string; edited_at?: string | null; deleted_at?: string | null; kind?: "text" | "file" | "event"; metadata?: Record<string, unknown>; deliveryStatus?: "sending" | "sent" | "failed" };
type MessagePin = { message_id: string; project_id: string; pinned_by: string; created_at: string };
type MessageRead = { message_id: string; reader_id: string; read_at: string };
type MessageReaction = { id: string; project_id: string; message_id: string; user_id: string; reaction: string; created_at: string };
const reactionChoices = ["👍", "❤️", "😂", "🎉", "👀", "🙏"] as const;
type MeetingProvider = "zoom" | "google_meet" | "microsoft_teams" | "custom";
type Meeting = { id: string; title: string; agenda: string; meeting_type: string; meeting_channel: string; starts_at: string; ends_at: string; timezone: string; status: string; meeting_url: string | null; meeting_provider: MeetingProvider | null; studio_note: string };
type SharedFile = { id: string; file_name: string; storage_path: string; mime_type: string; size_bytes: number; created_at: string };

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "application/zip", "video/mp4", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg"]);
const formatDate = (value: string) => new Date(value).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" });
const parseNairobiDateTimeInput = (value: string) => new Date(`${value}:00+03:00`);
const formatNairobiDateTimeInput = (value: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
};
const formatMessageTime = (value: string) => new Date(value).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });
const triggerConnectHaptic = (pattern: number | number[]) => { if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern); };
const nairobiDateKey = (value: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
const formatDayDivider = (value: string) => {
  const key = nairobiDateKey(value);
  const today = nairobiDateKey(new Date());
  const yesterday = nairobiDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  if (key === today) return "Today";
  if (key === yesterday) return "Yesterday";
  return new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });
};

// A chat's connection name is shared by everyone in it, so reopening a chat
// has to wait for the previous connection of that name to finish closing.
const closingChannels = new Map<string, Promise<unknown>>();

export function ProjectWorkroom({ projectId, studio, inbox = false, detailsOpen = false, searchOpen = false, openMeetingDialog = false, onMeetingDialogClose, onCloseSearch, projectTitle, projectReference, serviceName, projectStatus, participantName, participantEmail, paymentPreference, serviceSlug, initialMessage }: { projectId: string; studio: boolean; inbox?: boolean; detailsOpen?: boolean; searchOpen?: boolean; openMeetingDialog?: boolean; onMeetingDialogClose?: () => void; onCloseSearch?: () => void; projectTitle?: string; projectReference?: string; serviceName?: string; projectStatus?: string; participantName?: string; participantEmail?: string; paymentPreference?: string; serviceSlug?: string; initialMessage?: string }) {
  const navigate = useNavigate();
  const sendMessageAction = useServerFn(sendProjectMessage);
  const notifyMessageAction = useServerFn(notifyProjectMessage);
  const saveProjectAction = useServerFn(updateProject);
  const queryClient = useQueryClient();
  const [quickAction, setQuickAction] = useState<"quote" | "proof" | "payment" | "status" | "approve" | "pay" | null>(null);
  const statusProject = useQuery({ ...projectQuery(projectId), enabled: inbox && detailsOpen && studio && quickAction === "status" });
  const [nextProjectStatus, setNextProjectStatus] = useState("submitted");
  const [statusNote, setStatusNote] = useState("");
  const statusMutation = useMutation({ mutationFn: (data: ReturnType<typeof projectUpdateInput.parse>) => saveProjectAction({ data }), onSuccess: async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ["project", projectId] }), queryClient.invalidateQueries({ queryKey: ["projects"] }), queryClient.invalidateQueries({ queryKey: ["projects", "studio-dashboard"] })]); setQuickAction(null); } });
  useEffect(() => { setQuickAction(null); }, [projectId]);
  useEffect(() => { if (statusProject.data) { setNextProjectStatus(statusProject.data.status); setStatusNote(statusProject.data.progress_note ?? ""); } }, [statusProject.data]);
  const [userId, setUserId] = useState("");
  const userIdRef = useRef("");
  const chatChannelRef = useRef<any>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const shouldStickToBottomRef = useRef(true);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  const [chatConnection, setChatConnection] = useState<"connecting" | "connected" | "reconnecting" | "disconnected">("connecting");
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [otherOnline, setOtherOnline] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [readMessageIds, setReadMessageIds] = useState<Set<string>>(() => new Set());
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageReactions, setMessageReactions] = useState<MessageReaction[]>([]);
  const [messagePins, setMessagePins] = useState<MessagePin[]>([]);
  const [messageActionBusy, setMessageActionBusy] = useState<string | null>(null);
  const [reactionPickerMessageId, setReactionPickerMessageId] = useState<string | null>(null);
  const [messageActionMenuMessageId, setMessageActionMenuMessageId] = useState<string | null>(null);
  const [activePinnedMessageIndex, setActivePinnedMessageIndex] = useState(0);
  const [pendingPinnedMessageJump, setPendingPinnedMessageJump] = useState<string | null>(null);
  const reactionHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reactionBusyKeys, setReactionBusyKeys] = useState<Set<string>>(() => new Set());
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [chatSoundsEnabled, setChatSoundsEnabled] = useState(true);
  const chatAudioContextRef = useRef<AudioContext | null>(null);
  const chatSoundsEnabledRef = useRef(true);
  useEffect(() => {
    try { const stored = localStorage.getItem("muchera-connect-sounds"); const enabled = stored === null ? true : stored === "true"; setChatSoundsEnabled(enabled); chatSoundsEnabledRef.current = enabled; } catch { /* Optional preference. */ }
  }, []);
  useEffect(() => { chatSoundsEnabledRef.current = chatSoundsEnabled; try { localStorage.setItem("muchera-connect-sounds", String(chatSoundsEnabled)); } catch { /* Best-effort persistence. */ } }, [chatSoundsEnabled]);
  useEffect(() => { const toggle = () => setChatSoundsEnabled(value => !value); window.addEventListener("muchera-connect-toggle-sounds", toggle); return () => window.removeEventListener("muchera-connect-toggle-sounds", toggle); }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("muchera-connect-sounds-state", { detail: { enabled: chatSoundsEnabled } })); }, [chatSoundsEnabled]);
  useEffect(() => () => { const context = chatAudioContextRef.current; if (context && context.state !== "closed") void context.close(); }, []);
  function getChatAudioContext() {
    if (typeof window === "undefined") return null;
    try {
      const browserWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
      const AudioContextClass = window.AudioContext || browserWindow.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!chatAudioContextRef.current || chatAudioContextRef.current.state === "closed") chatAudioContextRef.current = new AudioContextClass();
      return chatAudioContextRef.current;
    } catch { return null; }
  }
  function unlockChatAudio() {
    if (!chatSoundsEnabledRef.current) return;
    const context = getChatAudioContext();
    if (context?.state === "suspended") void context.resume().catch(() => undefined);
  }
  function playChatSound(kind: "sent" | "received") {
    if (!chatSoundsEnabledRef.current) return;
    const context = getChatAudioContext();
    if (!context) return;
    const play = () => {
      if (!chatSoundsEnabledRef.current || context.state !== "running") return;
      try {
        const now = context.currentTime;
        // A short, distinct two-note incoming chime, similar in feel to a chat notification.
        const notes = kind === "sent"
          ? [{ frequency: 660, start: 0, duration: 0.075 }, { frequency: 880, start: 0.065, duration: 0.09 }]
          : [{ frequency: 880, start: 0, duration: 0.075 }, { frequency: 660, start: 0.085, duration: 0.11 }];
        for (const note of notes) {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(note.frequency, now + note.start);
          gain.gain.setValueAtTime(0.0001, now + note.start);
          gain.gain.exponentialRampToValueAtTime(kind === "sent" ? 0.065 : 0.075, now + note.start + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(now + note.start);
          oscillator.stop(now + note.start + note.duration + 0.01);
        }
      } catch { /* Sound is a non-blocking enhancement. */ }
    };
    // Browsers can finish resuming audio after the realtime event arrives. Queue the chime
    // instead of silently dropping it while the context is still suspended.
    if (context.state === "running") play();
    else if (context.state === "suspended") void context.resume().then(play).catch(() => undefined);
  }
  const messageIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => { messageIdsRef.current = new Set(messages.map(message => message.id)); }, [messages]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingLevel, setRecordingLevel] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserFrameRef = useRef<number | null>(null);
  const [voiceNote, setVoiceNote] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState("");
  const [voiceUrls, setVoiceUrls] = useState<Record<string, string>>({});
  const [failedAttachmentIds, setFailedAttachmentIds] = useState<Set<string>>(() => new Set());
  const uploadInFlightRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [meetingClock, setMeetingClock] = useState(() => Date.now());
  useEffect(() => { const timer = window.setInterval(() => setMeetingClock(Date.now()), 30000); return () => window.clearInterval(timer); }, []);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [quickRepliesOpen, setQuickRepliesOpen] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const loadingPreviewIdsRef = useRef<Set<string>>(new Set());
  const [messageSearch, setMessageSearch] = useState("");
  const messageSearchInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (searchOpen) messageSearchInputRef.current?.focus(); }, [searchOpen]);
  const [title, setTitle] = useState("Project check-in");
  const [agenda, setAgenda] = useState("");
  const [meetingAttachment, setMeetingAttachment] = useState<File | null>(null);
  const [rescheduleMeetingId, setRescheduleMeetingId] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [preferredProvider, setPreferredProvider] = useState<MeetingProvider | "none">("none");
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  useEffect(() => { if (openMeetingDialog) setMeetingDialogOpen(true); }, [openMeetingDialog]);
  const [busy, setBusy] = useState(false);
  const [pendingMessageSends, setPendingMessageSends] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [meetingLinks, setMeetingLinks] = useState<Record<string, string>>({});
  const [meetingProviders, setMeetingProviders] = useState<Record<string, MeetingProvider>>({});
  const [loading, setLoading] = useState(true);
  const showingCacheRef = useRef(false);
  const [connectionNotice, setConnectionNotice] = useState(false);
  // Normal handshakes take a moment; only mention a connection that stays down.
  useEffect(() => {
    if (chatConnection === "connected") { setConnectionNotice(false); return; }
    if (chatConnection === "disconnected") { setConnectionNotice(true); return; }
    const timer = setTimeout(() => setConnectionNotice(true), 3000);
    return () => clearTimeout(timer);
  }, [chatConnection]);
  const [nairobiTime, setNairobiTime] = useState(() => new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }));
  const canSend = body.trim().length > 0 && body.trim().length <= 5000;
  useEffect(() => {
    const markOffline = () => setChatConnection("disconnected");
    const markOnline = () => setChatConnection("reconnecting");
    window.addEventListener("offline", markOffline);
    window.addEventListener("online", markOnline);
    return () => { window.removeEventListener("offline", markOffline); window.removeEventListener("online", markOnline); };
  }, []);
  useEffect(() => { if (inbox) window.dispatchEvent(new CustomEvent("muchera-connect-presence", { detail: { projectId, online: otherOnline } })); }, [inbox, otherOnline]);
  useEffect(() => {
    if (!userId) return;
    setDraftReady(false);
    try {
      setBody(localStorage.getItem(`muchera-connect-draft:${userId}:${projectId}`) ?? "");
    } catch {
      setBody("");
    }
    setDraftReady(true);
  }, [projectId, userId]);
  useEffect(() => { if (!draftReady || !initialMessage) return; setBody(current => current.includes(initialMessage) ? current : current ? `${current}\n\n${initialMessage}` : initialMessage); document.getElementById("workroom-message")?.focus(); }, [draftReady, initialMessage, projectId]);
  useEffect(() => {
    if (!draftReady || !userId) return;
    const key = `muchera-connect-draft:${userId}:${projectId}`;
    try {
      if (body) localStorage.setItem(key, body);
      else localStorage.removeItem(key);
    } catch {
      // Draft persistence is best-effort when browser storage is unavailable.
    }
  }, [body, draftReady, projectId, userId]);
  useEffect(() => () => {
    const recorder = mediaRecorderRef.current;
    if (recorder?.state === "recording") { recorder.onstop = null; recorder.stop(); }
    if (analyserFrameRef.current !== null) window.cancelAnimationFrame(analyserFrameRef.current);
    if (audioContextRef.current && audioContextRef.current.state !== "closed") void audioContextRef.current.close();
    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
  }, []);
  useEffect(() => () => { if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl); }, [voicePreviewUrl]);
  useEffect(() => { const update = () => setNairobiTime(new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })); const timer = window.setInterval(update, 60000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (!isRecording) { setRecordingSeconds(0); return; } const timer = window.setInterval(() => setRecordingSeconds(value => value + 1), 1000); return () => window.clearInterval(timer); }, [isRecording]);
  const filteredMessages = useMemo(() => {
    const query = messageSearch.trim().toLocaleLowerCase();
    if (!query) return messages;
    return messages.filter(message => message.body.toLocaleLowerCase().includes(query) || formatDate(message.created_at).toLocaleLowerCase().includes(query));
  }, [messages, messageSearch]);
  async function refreshReadReceipts(messageRows: Message[]) {
    const userId = userIdRef.current;
    if (!messageRows.length || !userId) return;
    const incoming = messageRows.filter(message => message.sender_id !== userId);
    const messageIds = messageRows.map(message => message.id);
    const [receipts, existing] = await Promise.all([
      (supabase as any).from("project_message_reads").select("message_id,reader_id,read_at").in("message_id", messageIds),
      incoming.length
        ? (supabase as any).from("project_message_reads").select("message_id").eq("reader_id", userId).in("message_id", incoming.map(message => message.id))
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (!receipts.error) {
      const receiptRows = receipts.data ?? [];
      setReadMessageIds(new Set(receiptRows.filter((receipt: MessageRead) => receipt.reader_id !== userId).map((receipt: MessageRead) => receipt.message_id)));
    }
    if (!existing.error && incoming.length) {
      const seen = new Set((existing.data ?? []).map((receipt: { message_id: string }) => receipt.message_id));
      const unread = incoming.filter(message => !seen.has(message.id));
      if (unread.length) {
        const marked = await (supabase as any).from("project_message_reads").insert(unread.map(message => ({ message_id: message.id, reader_id: userId })));
        if (!marked.error) {
          setReadMessageIds(previous => { const next = new Set(previous); for (const message of unread) next.delete(message.id); return next; });
          for (const message of unread) window.dispatchEvent(new CustomEvent("muchera-connect-message-read", { detail: { project_id: projectId, message_id: message.id } }));
        }
      }
    }
  }

  async function refreshMessageReactions() {
    const { data, error } = await (supabase as any).from("project_message_reactions")
      .select("id,project_id,message_id,user_id,reaction,created_at")
      .eq("project_id", projectId);
    if (!error) setMessageReactions((data ?? []) as MessageReaction[]);
  }

  async function toggleMessageReaction(messageId: string, reaction: string) {
    if (!userId || reactionBusyKeys.has(messageId)) return;
    setReactionBusyKeys(previous => new Set(previous).add(messageId));
    try {
      const existing = messageReactions.find(item => item.message_id === messageId && item.user_id === userId);
      const result = existing
        ? existing.reaction === reaction
          ? await (supabase as any).from("project_message_reactions").delete().eq("id", existing.id)
          : await (supabase as any).from("project_message_reactions").update({ reaction }).eq("id", existing.id)
        : await (supabase as any).from("project_message_reactions").insert({ project_id: projectId, message_id: messageId, user_id: userId, reaction });
      if (result.error) throw result.error;
      setReactionPickerMessageId(null);
      await refreshMessageReactions();
    } catch (cause) {
      const failure = cause as { code?: string; message?: string };
      const code = failure?.code;
      const detail = failure?.message ?? "";
      if (code === "23505") await refreshMessageReactions();
      else if (code === "42501" || /row-level security|permission denied/i.test(detail)) setError("Reactions are currently blocked by the project access rules. Please refresh and try again.");
      else setError("Couldn't save that reaction. " + (detail ? detail.slice(0, 180) : "Check your connection and try again."));
    } finally {
      setReactionBusyKeys(previous => { const next = new Set(previous); next.delete(messageId); return next; });
    }
  }

  function clearReactionHold() {
    if (reactionHoldTimerRef.current) clearTimeout(reactionHoldTimerRef.current);
    reactionHoldTimerRef.current = null;
  }
  useEffect(() => () => { if (reactionHoldTimerRef.current) clearTimeout(reactionHoldTimerRef.current); }, []);


  async function refreshMessagePins() {
    const { data, error } = await (supabase as any).from("project_message_pins").select("message_id,project_id,pinned_by,created_at").eq("project_id", projectId).order("created_at", { ascending: false });
    if (!error) setMessagePins((data ?? []) as MessagePin[]);
  }

  async function manageMessage(message: Message, action: "edit" | "delete" | "pin" | "unpin") {
    if (!userId || messageActionBusy || message.kind !== "text") return;
    setMessageActionBusy(`${message.id}:${action}`); setError("");
    try {
      if (action === "edit") {
        const nextBody = window.prompt("Edit your message", message.body);
        if (nextBody === null) return;
        const { error } = await (supabase as any).rpc("edit_project_message", { p_message_id: message.id, p_body: nextBody });
        if (error) throw error;
      } else if (action === "delete") {
        if (!window.confirm("Delete this message? An audit record is retained for the studio.")) return;
        const { error } = await (supabase as any).rpc("delete_project_message", { p_message_id: message.id });
        if (error) throw error;
      } else if (action === "pin") {
        const { error } = await (supabase as any).from("project_message_pins").insert({ project_id: projectId, message_id: message.id, pinned_by: userId });
        if (error) throw error;
      } else {
        const { error } = await (supabase as any).from("project_message_pins").delete().eq("project_id", projectId).eq("message_id", message.id);
        if (error) throw error;
      }
      await Promise.all([refreshMessages(), refreshMessagePins()]);
    } catch (cause) {
      const failure = cause as { message?: string; code?: string; details?: string; hint?: string };
      console.warn(`[Muchera Connect] Message ${action} failed.`, { code: failure?.code ?? "unknown" });
      setError("That message action could not be completed. Please try again.");
    }
    finally { setMessageActionBusy(null); }
  }

  async function refreshMessages() {
    const { data, error } = await (supabase as any)
      .from("project_messages")
      .select("id,project_id,sender_id,body,created_at,edited_at,deleted_at,kind,metadata")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(200);
    if (error) throw error;
    const messageRows = ((data ?? []) as Message[]).reverse();
    setHasOlderMessages(messageRows.length === 200);
    showingCacheRef.current = false;
    setMessages(messageRows);
    void refreshMessageReactions();
    void refreshMessagePins();
    // Read receipts are secondary UI metadata; never hold the chat transcript behind them.
    void refreshReadReceipts(messageRows);
  }

  async function loadOlderMessages() {
    if (loadingOlderMessages || !hasOlderMessages || !messages.length) return;
    setLoadingOlderMessages(true);
    const list = messageListRef.current;
    const previousHeight = list?.scrollHeight ?? 0;
    try {
      const oldest = messages[0];
      if (!oldest) return;
      const { data, error } = await (supabase as any).from("project_messages")
        .select("id,project_id,sender_id,body,created_at,edited_at,deleted_at,kind,metadata")
        .eq("project_id", projectId)
        .or(`created_at.lt.${oldest.created_at},and(created_at.eq.${oldest.created_at},id.lt.${oldest.id})`)
        .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(200);
      if (error) throw error;
      const older = ((data ?? []) as Message[]).reverse();
      setHasOlderMessages(older.length === 200);
      if (older.length) {
        setMessages(previous => [...older.filter(message => !previous.some(item => item.id === message.id)), ...previous]);
        requestAnimationFrame(() => { if (list) list.scrollTop += list.scrollHeight - previousHeight; });
        void refreshReadReceipts(older);
      }
    } catch {
      setError("Older messages could not be loaded. Please try again.");
    } finally { setLoadingOlderMessages(false); }
  }

  async function refresh() {
    await refreshMessages();
    void refreshAuxiliary();
  }

  async function refreshAuxiliary() {
    const [mt, f] = await Promise.all([
      (supabase as any).from("project_meetings").select("id,title,agenda,meeting_type,meeting_channel,starts_at,ends_at,timezone,status,meeting_url,meeting_provider,studio_note").eq("project_id", projectId).order("starts_at", { ascending: true }).limit(50),
      (supabase as any).from("project_files").select("id,file_name,storage_path,mime_type,size_bytes,created_at").eq("project_id", projectId).order("created_at", { ascending: false }).limit(50),
    ]);
    if (!mt.error) setMeetings((mt.data ?? []) as Meeting[]);
    if (!f.error) setFiles((f.data ?? []) as SharedFile[]);
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        // The stored session avoids a network round trip; the database still checks access.
        const { data, error: authError } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (authError || !user) throw new Error("Sign in to use your project workroom.");
        if (!active) return;
        userIdRef.current = user.id;
        setUserId(user.id);
        const cached = recallChat<Message>(user.id, projectId);
        if (cached) {
          showingCacheRef.current = true;
          cached.forEach(message => messageIdsRef.current.add(message.id));
          setMessages(cached);
          setHasOlderMessages(cached.length === 200);
          setLoading(false);
        }
        // Presence is private to Muchera Connect. Standalone project pages must
        // never make a participant appear online in the Connect chat header.
        if (inbox) void chatChannelRef.current?.track({ user_id: user.id, studio, online_at: new Date().toISOString() });
        await refreshMessages();
        if (active) void refreshAuxiliary();
      } catch (e) {
        const failure = e as { code?: unknown; message?: unknown; details?: unknown; hint?: unknown };
        const code = typeof failure?.code === "string" ? failure.code : "";
        const message = typeof failure?.message === "string" ? failure.message : "";
        console.error("[Muchera Connect] Initial workroom load failed", {
          code,
          message,
          details: typeof failure?.details === "string" ? failure.details : undefined,
          hint: typeof failure?.hint === "string" ? failure.hint : undefined,
        });
        if (active) {
          setError(message
            ? `The workroom could not be loaded: ${message.slice(0, 220)}${code ? ` (${code})` : ""}`
            : "The workroom could not be loaded. Check your connection and try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
      // The parent inbox forwards its single realtime INSERT event here so
      // the conversation preview and open workroom render the same row together.
      const receiveInboxMessage = (event: Event) => {
        const row = (event as CustomEvent<Message>).detail;
        if (!row?.id || row.project_id !== projectId) return;
        messageIdsRef.current.add(row.id);
        setMessages(previous => {
          const existing = previous.find(message => message.id === row.id);
          const next = existing
            ? previous.map(message => message.id === row.id ? { ...row, deliveryStatus: "sent" as const } : message)
            : [...previous, { ...row, deliveryStatus: "sent" as const }];
          return next.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        });
      };
      window.addEventListener("muchera-connect-message-updated", receiveInboxMessage);
      let hasSubscribedOnce = false;
      const topic = `workroom-${projectId}`;
      let retry: ReturnType<typeof setTimeout> | undefined;
      let current: ReturnType<typeof supabase.channel> | null = null;
      const close = () => {
        if (!current) return;
        const closing: Promise<unknown> = Promise.resolve(supabase.removeChannel(current)).finally(() => { if (closingChannels.get(topic) === closing) closingChannels.delete(topic); });
        closingChannels.set(topic, closing);
        current = null;
        chatChannelRef.current = null;
      };
      const connect = () => {
      if (!active) return;
      const pending = closingChannels.get(topic);
      if (pending) { void pending.then(connect, connect); return; }
      const channel = supabase.channel(topic, { config: { presence: { key: crypto.randomUUID() }, broadcast: { self: false } } })
      .on("presence", { event: "sync" }, () => {
        if (!inbox) { setOtherOnline(false); return; }
        const presence = channel.presenceState() as Record<string, Array<{ user_id?: string }>>;
        setOtherOnline(Object.values(presence).flat().some(member => member.user_id && member.user_id !== userIdRef.current));
      })
      .on("broadcast", { event: "typing" }, ({ payload }: { payload: { user_id?: string; typing?: boolean } }) => {
        if (!payload?.user_id || payload.user_id === userIdRef.current) return;
        setOtherTyping(!!payload.typing);
        if (remoteTypingTimerRef.current) clearTimeout(remoteTypingTimerRef.current);
        if (payload.typing) remoteTypingTimerRef.current = setTimeout(() => setOtherTyping(false), 2600);
      })
      // Broadcast delivers the committed message directly to the open workroom.
      // Postgres Changes remains the durable fallback and is deduplicated by ID.
      .on("broadcast", { event: "message" }, ({ payload }: { payload: { message?: Message } }) => {
        const row = payload?.message;
        if (!row?.id || row.project_id !== projectId) return;
        messageIdsRef.current.add(row.id);
        window.dispatchEvent(new CustomEvent("muchera-connect-message-updated", { detail: row }));
        setMessages(previous => {
          const existing = previous.find(message => message.id === row.id);
          const next = existing
            ? previous.map(message => message.id === row.id ? { ...row, deliveryStatus: "sent" as const } : message)
            : [...previous, { ...row, deliveryStatus: "sent" as const }];
          return next.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_messages", filter: `project_id=eq.${projectId}` }, ({ new: row }: { new: Message }) => {
        if (!row?.id) return;
        messageIdsRef.current.add(row.id);
        window.dispatchEvent(new CustomEvent("muchera-connect-message-updated", { detail: row }));
        setMessages(previous => {
          const existing = previous.find(message => message.id === row.id);
          const next = existing ? previous.map(message => message.id === row.id ? { ...row, deliveryStatus: "sent" as const } : message) : [...previous, { ...row, deliveryStatus: "sent" as const }];
          return next.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        });
        if (row.sender_id !== userIdRef.current && userIdRef.current) {
          void (supabase as any).from("project_message_reads").insert({ message_id: row.id, reader_id: userIdRef.current }).then(({ error }: { error: unknown }) => {
            if (!error) {
              setReadMessageIds(previous => { const next = new Set(previous); next.delete(row.id); return next; });
              window.dispatchEvent(new CustomEvent("muchera-connect-message-read", { detail: { project_id: projectId, message_id: row.id } }));
            }
          });
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "project_messages", filter: `project_id=eq.${projectId}` }, ({ new: row }: { new: Message }) => { if (row?.id) setMessages(previous => previous.map(message => message.id === row.id ? { ...message, ...row } : message)); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_message_pins", filter: `project_id=eq.${projectId}` }, () => { void refreshMessagePins(); })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "project_message_pins" }, payload => { const row = payload.old as unknown as MessagePin; if (row?.project_id === projectId) void refreshMessagePins(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_message_reactions", filter: `project_id=eq.${projectId}` }, () => { void refreshMessageReactions(); })
      // Postgres Changes does not support DELETE filters; FULL replica identity lets us scope it safely.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "project_message_reactions" }, payload => { const row = payload.old as unknown as MessageReaction; if (row?.project_id === projectId) void refreshMessageReactions(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_message_reads" }, ({ new: row }: { new: MessageRead }) => {
        if (!row?.message_id || row.reader_id === userIdRef.current || !messageIdsRef.current.has(row.message_id)) return;
        setReadMessageIds(previous => new Set([...previous, row.message_id]));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "project_meetings", filter: `project_id=eq.${projectId}` }, () => { void refreshAuxiliary(); })      .on("postgres_changes", { event: "*", schema: "public", table: "project_files", filter: `project_id=eq.${projectId}` }, () => { void refreshAuxiliary(); })
      current = channel;
      chatChannelRef.current = channel;
      channel.subscribe(async (status: string) => {
        // Ignore late signals from a chat that has already been closed.
        if (!active || current !== channel) return;
        if (status === "SUBSCRIBED") {
          setChatConnection("connected");
          // Reconcile persisted rows only after a reconnect, not on the first
          // subscription when the initial workroom load is already running.
          if (hasSubscribedOnce && active) void refresh().catch(() => undefined);
          hasSubscribedOnce = true;
          if (inbox && userIdRef.current) await channel.track({ user_id: userIdRef.current, studio, online_at: new Date().toISOString() });
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setChatConnection(navigator.onLine ? "reconnecting" : "disconnected");
          // A closed connection does not rejoin by itself.
          if (status === "CLOSED") { close(); retry = setTimeout(connect, 2000); }
        }
      });
      };
      connect();
    return () => { active = false; window.removeEventListener("muchera-connect-message-updated", receiveInboxMessage); if (typingTimerRef.current) clearTimeout(typingTimerRef.current); if (remoteTypingTimerRef.current) clearTimeout(remoteTypingTimerRef.current); if (retry) clearTimeout(retry); close(); };
  }, [projectId, inbox]);

  function publishCommittedMessage(message: Message) {
    // Update same-tab inboxes immediately, then deliver directly to the other
    // participant's already-open workroom without waiting for Postgres Changes.
    window.dispatchEvent(new CustomEvent("muchera-connect-message-updated", { detail: message }));
    void chatChannelRef.current?.send({ type: "broadcast", event: "message", payload: { message } });
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    unlockChatAudio();
    const messageBody = body.trim();
    if (!messageBody || messageBody.length > 5000 || !userId) return;
    const temporaryId = `optimistic-${crypto.randomUUID()}`;
    const optimisticMessage: Message = { id: temporaryId, project_id: projectId, sender_id: userId, body: messageBody, created_at: new Date().toISOString(), kind: "text", metadata: replyTo ? { reply_to: { message_id: replyTo.id, sender_id: replyTo.sender_id, body: replyTo.body, created_at: replyTo.created_at } } : {}, deliveryStatus: "sending" };
    triggerConnectHaptic(12);
    setPendingMessageSends(count => count + 1); setError(""); setNotice(""); setBody("");
    const replySnapshot = replyTo;
    setReplyTo(null);
    setMessages(previous => [...previous.filter(message => !(message.deliveryStatus === "failed" && message.body === messageBody)), optimisticMessage]);
    shouldStickToBottomRef.current = true;
    void chatChannelRef.current?.send({ type: "broadcast", event: "typing", payload: { user_id: userId, typing: false } });
    try {
      const saved = await sendMessageAction({ data: { projectId, body: messageBody, ...(replySnapshot ? { replyToMessageId: replySnapshot.id } : {}) } }) as Message;
      publishCommittedMessage(saved);
      setMessages(previous => [...previous.filter(message => message.id !== temporaryId && message.id !== saved.id), { ...saved, deliveryStatus: "sent" as const }].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
      playChatSound("sent");
      triggerConnectHaptic([18, 70, 18]);
      void notifyMessageAction({ data: { messageId: saved.id } }).catch(() => undefined);
    } catch {
      setMessages(previous => previous.map(message => message.id === temporaryId ? { ...message, deliveryStatus: "failed" } : message));
      setBody(current => current || messageBody);
      setReplyTo(current => current ?? replySnapshot);
      triggerConnectHaptic([45, 70, 45]);
      setError("Message not sent. Check your connection and try again.");
    } finally { setPendingMessageSends(count => Math.max(0, count - 1)); }
  }

  async function retryFailedMessage(message: Message) {
    if (message.deliveryStatus !== "failed" || !message.body.trim()) return;
    setPendingMessageSends(count => count + 1);
    setError("");
    setMessages(previous => previous.map(item => item.id === message.id ? { ...item, deliveryStatus: "sending" } : item));
    try {
      const quoted = message.metadata?.["reply_to"] as { message_id?: string } | undefined;
      const saved = await sendMessageAction({ data: { projectId, body: message.body, ...(quoted?.message_id ? { replyToMessageId: quoted.message_id } : {}) } }) as Message;
      publishCommittedMessage(saved);
      setMessages(previous => [...previous.filter(item => item.id !== message.id && item.id !== saved.id), { ...saved, deliveryStatus: "sent" as const }].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
      playChatSound("sent");
      void notifyMessageAction({ data: { messageId: saved.id } }).catch(() => undefined);
    } catch {
      setMessages(previous => previous.map(item => item.id === message.id ? { ...item, deliveryStatus: "failed" } : item));
      setError("Message still could not be sent. Check your connection and retry.");
    } finally { setPendingMessageSends(count => Math.max(0, count - 1)); }
  }

  // Reconcile at recovery boundaries instead of polling message history.
  useEffect(() => {
    if (loading) return;
    const recover = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void refresh().catch(() => undefined);
    };
    window.addEventListener("online", recover);
    document.addEventListener("visibilitychange", recover);
    return () => {
      window.removeEventListener("online", recover);
      document.removeEventListener("visibilitychange", recover);
    };
  }, [chatConnection, loading, projectId]);

  useEffect(() => {
    if (loading || !userId || showingCacheRef.current) return;
    rememberChat(userId, projectId, messages.filter(message => message.deliveryStatus !== "sending" && message.deliveryStatus !== "failed"));
  }, [messages, loading, userId, projectId]);

  // Play the incoming chime however a message arrived: realtime or the 10-second refresh.
  // The first load is silent, and so are older pages of history.
  const heardMessagesRef = useRef<{ projectId: string; ids: Set<string>; latest: number } | null>(null);
  useEffect(() => {
    if (loading || !userId || showingCacheRef.current) return;
    const heard = heardMessagesRef.current?.projectId === projectId ? heardMessagesRef.current : null;
    const hasNewIncoming = !!heard && messages.some(message => message.sender_id !== userId && !heard.ids.has(message.id) && Date.parse(message.created_at) >= heard.latest);
    heardMessagesRef.current = {
      projectId,
      ids: new Set([...(heard?.ids ?? []), ...messages.map(message => message.id)]),
      latest: messages.reduce((latest, message) => message.deliveryStatus === "sending" || message.deliveryStatus === "failed" ? latest : Math.max(latest, Date.parse(message.created_at)), heard?.latest ?? 0),
    };
    if (hasNewIncoming) playChatSound("received");
  }, [messages, loading, userId, projectId]);

  useEffect(() => {
    const list = messageListRef.current;
    if (list && shouldStickToBottomRef.current) list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages, otherTyping]);

  function jumpToMessage(messageId: string) {
    const target = document.getElementById(`connect-message-${messageId}`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.add("ring-2", "ring-teal-500/70");
      window.setTimeout(() => target.classList.remove("ring-2", "ring-teal-500/70"), 1400);
      return;
    }

    // Pinned messages can be older than the latest 200-message page.
    // Fetch the exact project-scoped row so the pin remains a working shortcut.
    void (async () => {
      const { data, error } = await (supabase as any).from("project_messages")
        .select("id,project_id,sender_id,body,created_at,edited_at,deleted_at,kind,metadata")
        .eq("project_id", projectId)
        .eq("id", messageId)
        .maybeSingle();
      if (error || !data) {
        setError("That pinned message could not be loaded. It may have been deleted.");
        return;
      }
      setMessages(previous => previous.some(message => message.id === messageId)
        ? previous
        : [...previous, data as Message].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
      setPendingPinnedMessageJump(messageId);
    })();
  }

  useEffect(() => {
    if (!pendingPinnedMessageJump) return;
    const target = document.getElementById(`connect-message-${pendingPinnedMessageJump}`);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.classList.add("ring-2", "ring-teal-500/70");
    window.setTimeout(() => target.classList.remove("ring-2", "ring-teal-500/70"), 1400);
    setPendingPinnedMessageJump(null);
  }, [messages, pendingPinnedMessageJump]);

  function handleMessageKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSend && !busy) event.currentTarget.form?.requestSubmit();
    }
  }

  function handleMessageChange(value: string) {
    setBody(value);
    if (!userId || !chatChannelRef.current) return;
    void chatChannelRef.current.send({ type: "broadcast", event: "typing", payload: { user_id: userId, typing: true } });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      void chatChannelRef.current?.send({ type: "broadcast", event: "typing", payload: { user_id: userId, typing: false } });
    }, 1400);
  }

  async function requestMeeting(event: FormEvent) {
    event.preventDefault();
    if (!userId || busy || !startsAt || !endsAt) return;
    const start = parseNairobiDateTimeInput(startsAt); const end = parseNairobiDateTimeInput(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start <= new Date() || end <= start || end.getTime() - start.getTime() > 3 * 60 * 60 * 1000) {
      setError("Choose a future time and a meeting duration of up to three hours.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    let attachment: { path: string; name: string; mimeType: string; size: number } | null = null;
    let attachmentFileId: string | null = null;
    let meetingRequestSaved = false;
    try {
      if (meetingAttachment) {
        if (!allowedTypes.has(meetingAttachment.type) || meetingAttachment.size < 1 || meetingAttachment.size > 20 * 1024 * 1024) {
          setError("Use a PDF, image, ZIP, MP4, DOCX, XLSX or audio file up to 20 MB.");
          return;
        }
        const safeName = meetingAttachment.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 150) || "meeting-file";
        const path = `${projectId}/${crypto.randomUUID()}-${safeName}`;
        const uploaded = await supabase.storage.from("project-workroom-files").upload(path, meetingAttachment, { contentType: meetingAttachment.type, upsert: false });
        if (uploaded.error) throw new Error("Meeting attachment upload failed. The meeting was not requested.");
        attachment = { path, name: meetingAttachment.name.slice(0, 180), mimeType: meetingAttachment.type, size: meetingAttachment.size };
      }

      const result = rescheduleMeetingId
        ? await (supabase as any).rpc("reschedule_project_meeting", { p_meeting_id: rescheduleMeetingId, p_title: title.trim(), p_agenda: agenda.trim(), p_starts_at: start.toISOString(), p_ends_at: end.toISOString() }).then(({ data, error }: { data: string | null; error: unknown }) => ({ data: data ? { id: data } : null, error }))
        : await (supabase as any).from("project_meetings").insert({ project_id: projectId, created_by: userId, title: title.trim(), agenda: agenda.trim(), meeting_type: "project_review", meeting_channel: "video", starts_at: start.toISOString(), ends_at: end.toISOString(), timezone: "Africa/Nairobi", meeting_provider: preferredProvider === "none" ? null : preferredProvider }).select("id").single();

      if (result.error || !result.data) throw new Error("Meeting request could not be sent. Please check the date and try again.");
      meetingRequestSaved = true;

      let attachmentShared = true;
      if (attachment) {
        const fileRecord = await (supabase as any).from("project_files").insert({ project_id: projectId, uploaded_by: userId, file_name: attachment.name, storage_path: attachment.path, mime_type: attachment.mimeType, size_bytes: attachment.size }).select("id").single();
        if (fileRecord.error || !fileRecord.data) {
          attachmentShared = false;
          const cleanup = await supabase.storage.from("project-workroom-files").remove([attachment.path]);
          if (cleanup.error) console.warn("[Muchera Connect] Meeting attachment storage cleanup failed.", cleanup.error);
        } else {
          attachmentFileId = fileRecord.data.id;
          const uploadedAttachment = attachment;
          try {
            const fileMessage = await sendMessageAction({ data: { projectId, body: `Shared a file: ${uploadedAttachment.name}`, fileId: attachmentFileId } }) as Message;
            publishCommittedMessage(fileMessage);
            setMessages(previous => [...previous.filter(message => message.id !== fileMessage.id), { ...fileMessage, deliveryStatus: "sent" as const }].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
            void notifyMessageAction({ data: { messageId: fileMessage.id } }).catch(() => undefined);
            attachmentFileId = null;
            attachment = null;
          } catch (messageError) {
            attachmentShared = false;
            const recordCleanup = await (supabase as any).from("project_files").delete().eq("id", attachmentFileId).eq("project_id", projectId);
            const storageCleanup = await supabase.storage.from("project-workroom-files").remove([uploadedAttachment.path]);
            if (recordCleanup.error || storageCleanup.error) console.warn("[Muchera Connect] Meeting attachment rollback was incomplete.", recordCleanup.error, storageCleanup.error);
            attachmentFileId = null;
            attachment = null;
            console.warn("[Muchera Connect] Meeting was saved, but its attachment message failed.", messageError);
          }
        }
      }

      setNotice(attachmentShared && meetingAttachment
        ? "Meeting request and attachment sent. The file is now in the project conversation."
        : meetingAttachment
          ? "Meeting request sent, but its attachment could not be shared. You can upload it in the conversation."
          : rescheduleMeetingId
            ? "Reschedule request sent. The previous meeting has been cancelled and the studio will confirm the new time."
            : "Meeting request sent. The studio will confirm it and share joining details.");
      setAgenda("");
      setMeetingAttachment(null);
      setRescheduleMeetingId(null);
      setPreferredProvider("none");
      setMeetingDialogOpen(false);
      onMeetingDialogClose?.();
      await refresh().catch(() => undefined);
    } catch (requestError) {
      if (attachmentFileId) {
        const recordCleanup = await (supabase as any).from("project_files").delete().eq("id", attachmentFileId).eq("project_id", projectId);
        if (recordCleanup.error) console.warn("[Muchera Connect] Meeting attachment record cleanup failed.", recordCleanup.error);
      }
      if (attachment) {
        const storageCleanup = await supabase.storage.from("project-workroom-files").remove([attachment.path]);
        if (storageCleanup.error) console.warn("[Muchera Connect] Meeting attachment storage cleanup failed.", storageCleanup.error);
      }
      if (meetingRequestSaved) {
        setNotice("Meeting request sent, but the attachment could not be shared. You can upload it in the conversation.");
        setAgenda("");
        setMeetingAttachment(null);
        setRescheduleMeetingId(null);
        setPreferredProvider("none");
        setMeetingDialogOpen(false);
        onMeetingDialogClose?.();
        await refresh().catch(() => undefined);
      } else {
        setError(requestError instanceof Error ? requestError.message : "Meeting request failed. Check your connection and try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function createZoomMeeting(meetingId: string) {
    if (!studio || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await createZoomProjectMeeting({ data: { meetingId } });
      setNotice("Zoom meeting created and confirmed. The client can now join from this project.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Zoom meeting could not be created.");
    } finally { setBusy(false); }
  }

  async function updateMeetingStatus(meetingId: string, status: "confirmed" | "cancelled" | "completed", meetingUrl?: string, provider?: MeetingProvider) {
    if (!userId || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = studio
        ? await (supabase as any).rpc("studio_update_project_meeting", {
            p_meeting_id: meetingId,
            p_status: status,
            p_meeting_url: meetingUrl ?? null,
            p_meeting_provider: provider ?? null,
          })
        : status === "cancelled"
          ? await (supabase as any).rpc("client_cancel_project_meeting", { p_meeting_id: meetingId })
          : { error: new Error("Clients may only cancel their own meetings.") };
      if (result.error) {
        setError("Meeting status could not be updated.");
        return;
      }
      await refresh().catch(() => undefined);
    } catch {
      setError("Meeting status could not be updated. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadFile(file?: File): Promise<boolean> {
    // State updates are not immediate, so a ref is what stops a double tap.
    if (!file || !userId || busy || uploadInFlightRef.current) return false;
    if (!allowedTypes.has(file.type) || file.size < 1 || file.size > 20 * 1024 * 1024) { setError("Use a supported project file or voice note up to 20 MB."); return false; }
    uploadInFlightRef.current = true;
    setBusy(true); setError(""); setNotice(""); setUploadingFileName(file.name);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 150) || "shared-file";
    const path = `${projectId}/${crypto.randomUUID()}-${safeName}`;
    let uploadedToStorage = false;
    try {
      const uploaded = await supabase.storage.from("project-workroom-files").upload(path, file, { contentType: file.type, upsert: false });
      if (uploaded.error) throw uploaded.error;
      uploadedToStorage = true;
      const record = await (supabase as any).from("project_files").insert({ project_id: projectId, uploaded_by: userId, file_name: file.name.slice(0, 180), storage_path: path, mime_type: file.type, size_bytes: file.size }).select("id").single();
      if (record.error || !record.data) {
        const cleanup = await supabase.storage.from("project-workroom-files").remove([path]);
        if (cleanup.error) console.warn("[Muchera Connect] Failed to roll back an unreferenced upload.", cleanup.error);
        throw new Error("The file record could not be saved. The upload was rolled back.");
      }
      let fileMessage: Message;
      try {
        fileMessage = await sendMessageAction({ data: { projectId, body: `Shared a file: ${file.name.slice(0, 180)}`, fileId: record.data.id } }) as Message;
      } catch (messageError) {
        const fileRecordCleanup = await (supabase as any).from("project_files").delete().eq("id", record.data.id).eq("project_id", projectId);
        const storageCleanup = await supabase.storage.from("project-workroom-files").remove([path]);
        if (fileRecordCleanup.error || storageCleanup.error) console.warn("[Muchera Connect] File message rollback was incomplete.", fileRecordCleanup.error, storageCleanup.error);
        throw new Error(messageError instanceof Error ? messageError.message : "The file uploaded, but its conversation message could not be saved. Please try again.");
      }
      setMessages(previous => [...previous.filter(message => message.id !== fileMessage.id), { ...fileMessage, deliveryStatus: "sent" as const }].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
      setNotice(file.type.startsWith("audio/") ? "Voice note sent." : "File shared in the conversation.");
      void notifyMessageAction({ data: { messageId: fileMessage.id } }).catch(() => undefined);
      await refresh().catch(() => undefined);
      return true;
    } catch (reason) {
      if (uploadedToStorage) {
        // The database insert path already attempts cleanup; this second cleanup is safe
        // and protects against a thrown network error during that rollback.
        await supabase.storage.from("project-workroom-files").remove([path]).catch(() => undefined);
      }
      setError(reason instanceof Error ? reason.message : "File upload failed. Check your connection and try again.");
      return false;
    } finally {
      uploadInFlightRef.current = false;
      setBusy(false);
      setUploadingFileName("");
    }
  }
  async function startVoiceRecording() {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Voice recording is not supported in this browser. You can still send a text message or upload an audio file.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordingChunksRef.current = [];
      try {
        const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) throw new Error("Audio metering is not supported.");
        const audioContext = new AudioContextClass();
        audioContextRef.current = audioContext;
        // A newly-created context can remain suspended by browser autoplay policy.
        // Resume it from the microphone-button gesture before starting the meter.
        if (audioContext.state !== "running") await audioContext.resume();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.18;
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        const sampleLevel = () => {
          if (audioContext.state !== "running") {
            analyserFrameRef.current = window.requestAnimationFrame(sampleLevel);
            return;
          }
          analyser.getByteTimeDomainData(samples);
          let energy = 0;
          for (const sample of samples) { const normalized = (sample - 128) / 128; energy += normalized * normalized; }
          const rms = Math.sqrt(energy / samples.length);
          const level = Math.min(100, Math.round(rms * 520));
          setRecordingLevel(level);
          analyserFrameRef.current = window.requestAnimationFrame(sampleLevel);
        };
        sampleLevel();
      } catch (meterError) {
        console.warn("[Muchera Connect] Microphone level meter could not start.", meterError);
        setRecordingLevel(0);
      }
      const preferredType = ["audio/webm", "audio/mp4", "audio/ogg"].find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, preferredType ? { mimeType: preferredType } : undefined);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = event => {
        if (!event.data.size) return;
        recordingChunksRef.current.push(event.data);
        const total = recordingChunksRef.current.reduce((sum, chunk) => sum + (chunk instanceof Blob ? chunk.size : 0), 0);
        if (total > 20 * 1024 * 1024) {
          setError("Voice notes are limited to 20 MB. This recording has been stopped.");
          if (recorder.state === "recording") recorder.stop();
        }
      };
      recorder.onstop = () => {
        const mimeType = (recorder.mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
        const blob = new Blob(recordingChunksRef.current, { type: mimeType });
        if (blob.size > 0 && blob.size <= 20 * 1024 * 1024 && allowedTypes.has(mimeType)) {
          const extension = mimeType === "audio/mp4" ? "m4a" : mimeType === "audio/ogg" ? "ogg" : mimeType === "audio/mpeg" ? "mp3" : "webm";
          const file = new File([blob], `voice-note-${Date.now()}.${extension}`, { type: mimeType });
          setVoiceNote(file);
          setVoicePreviewUrl(URL.createObjectURL(blob));
          setError("");
        } else if (blob.size > 0) {
          setError("This browser produced an unsupported audio format. Try another browser or upload an audio file.");
        }
        if (analyserFrameRef.current !== null) window.cancelAnimationFrame(analyserFrameRef.current);
        analyserFrameRef.current = null;
        if (audioContextRef.current && audioContextRef.current.state !== "closed") void audioContextRef.current.close();
        audioContextRef.current = null;
        setRecordingLevel(0);
        stream.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);
      };
      recorder.start(1000);
      setIsRecording(true);
      setError("");
    } catch {
      mediaStreamRef.current?.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
      setIsRecording(false);
      setError("Microphone access was unavailable. Allow microphone permission and try again.");
    }
  }

  function stopVoiceRecording() {
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  }

  const loadVoiceNote = useCallback(async (message: Message) => {
    // A broken attachment is reported on its own bubble, not across the whole chat.
    const fail = (step: string, reason?: string) => {
      console.warn("[Muchera Connect] Attachment could not be loaded.", { messageId: message.id, step, reason });
      setFailedAttachmentIds(current => new Set(current).add(message.id));
    };
    setFailedAttachmentIds(current => {
      if (!current.has(message.id)) return current;
      const next = new Set(current); next.delete(message.id); return next;
    });
    const fileId = message.metadata?.["file_id"];
    if (typeof fileId !== "string") { fail("message has no file id"); return; }
    const { data: file, error: fileError } = await (supabase as any).from("project_files").select("storage_path").eq("id", fileId).eq("project_id", projectId).maybeSingle();
    if (fileError || !file || typeof file.storage_path !== "string" || !file.storage_path.startsWith(`${projectId}/`)) { fail("file record", fileError?.message ?? "record not found"); return; }
    const { data, error } = await supabase.storage.from("project-workroom-files").createSignedUrl(file.storage_path, PRIVATE_LINK_TTL_SECONDS);
    if (error || !data?.signedUrl) { fail("signed URL", error?.message); return; }
    setVoiceUrls(current => ({ ...current, [message.id]: data.signedUrl }));
  }, [projectId]);

  useEffect(() => {
    for (const message of messages) {
      const mimeType = String(message.metadata?.["mime_type"] ?? "").toLowerCase();
      const fileName = String(message.metadata?.["file_name"] ?? message.body.replace("Shared a file: ", ""));
      const isAudioFile = mimeType.startsWith("audio/") || /\.(webm|ogg|oga|mp3|m4a|mp4|wav|aac)$/i.test(fileName);
      if (message.kind !== "file" || (!mimeType.startsWith("image/") && !isAudioFile) || voiceUrls[message.id] || failedAttachmentIds.has(message.id) || loadingPreviewIdsRef.current.has(message.id)) continue;
      loadingPreviewIdsRef.current.add(message.id);
      void loadVoiceNote(message).finally(() => loadingPreviewIdsRef.current.delete(message.id));
    }
  }, [failedAttachmentIds, loadVoiceNote, messages, voiceUrls]);

  // Storage preview URLs are short-lived. Refresh already-open previews
  // before expiry so long-running conversations do not show broken media.
  useEffect(() => {
    const timer = window.setInterval(() => {
      for (const message of messages) {
        if (message.kind !== "file" || !voiceUrls[message.id] || loadingPreviewIdsRef.current.has(message.id)) continue;
        loadingPreviewIdsRef.current.add(message.id);
        void loadVoiceNote(message).finally(() => loadingPreviewIdsRef.current.delete(message.id));
      }
    }, PRIVATE_LINK_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [loadVoiceNote, messages, voiceUrls]);

  async function downloadFileById(fileId: string) {
    const { data: file, error } = await (supabase as any).from("project_files").select("id,file_name,storage_path,mime_type,size_bytes,created_at").eq("id", fileId).eq("project_id", projectId).maybeSingle();
    if (error || !file || typeof file.storage_path !== "string" || !file.storage_path.startsWith(`${projectId}/`)) { setError("This attachment is no longer available in the project file vault."); return; }
    await downloadFile(file as SharedFile);
  }

  async function downloadFile(file: SharedFile) {
    if (!file.storage_path.startsWith(`${projectId}/`)) { setError("This file does not belong to the current project."); return; }
    const { data, error: downloadError } = await supabase.storage.from("project-workroom-files").download(file.storage_path);
    if (downloadError || !data) { setError("File download failed."); return; }
    const url = URL.createObjectURL(data); const a = document.createElement("a"); a.href = url; a.download = file.file_name; a.click(); URL.revokeObjectURL(url);
  }

  const upcoming = useMemo(() => meetings.filter(m => m.status === "requested" || m.status === "confirmed"), [meetings]);
  const nextConfirmedMeeting = useMemo(() => meetings.filter(meeting => meeting.status === "confirmed" && !!meeting.meeting_url && new Date(meeting.ends_at).getTime() >= Date.now()).sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0] ?? null, [meetings]);
  if (loading) return <section className="mt-6 rounded-2xl border border-line bg-card p-6" aria-busy="true"><p className="text-sm text-muted-foreground">Loading your secure workroom…</p></section>;

  return <section className={inbox ? "connect-chat-open connect-chat-room h-full w-full min-w-0 min-h-0" : "mt-6 space-y-4"} aria-label="Project workroom">
    {!inbox && <header className="flex items-center justify-between gap-3"><div><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">MUCHERA CONNECT</p><h2 className="mt-1 font-display text-2xl tracking-tight">Project chat</h2></div><span className="text-xs text-muted-foreground">Private workspace</span></header>}
    <div className={inbox ? "grid h-full w-full min-w-0 min-h-0 grid-cols-1 gap-0" : "grid gap-4"}>
      <section onPointerDownCapture={unlockChatAudio} className={inbox ? "flex h-full min-h-0 min-w-0 flex-col rounded-none border-0 bg-transparent p-0" : "rounded-xl border border-line/70 bg-card p-4 sm:p-5"}>{connectionNotice && chatConnection !== "connected" && <div role="status" aria-live="polite" className={`mx-2 mt-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${chatConnection === "disconnected" ? "border-amber-500/25 bg-amber-500/5 text-amber-800 dark:text-amber-200" : "border-line bg-muted/30 text-muted-foreground"}`}><span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-current"/>{chatConnection === "connecting" ? "Connecting to live updates…" : chatConnection === "reconnecting" ? "Reconnecting to live updates… Messages can still be sent." : "You’re offline. Check your internet connection."}</div>}{(error || notice) && <div role={error ? "alert" : "status"} aria-live="polite" className={`mx-2 mt-2 flex shrink-0 items-start gap-2 rounded-xl p-3 text-sm ${error ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground"}`}><span className="min-w-0 flex-1">{error || notice}</span><button type="button" onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss notification" className="grid h-6 w-6 shrink-0 place-items-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"><X className="h-3.5 w-3.5"/></button></div>}<div className={`connect-message-search flex items-center gap-2 overflow-hidden transition-all duration-200 ease-out ${inbox && !searchOpen ? "pointer-events-none max-h-0 -translate-y-1 opacity-0" : "mb-2 max-h-14 translate-y-0 opacity-100"}`} aria-hidden={inbox && !searchOpen}><Search className="h-4 w-4 shrink-0 text-muted-foreground"/><Input ref={messageSearchInputRef} aria-label="Search project messages" tabIndex={inbox && !searchOpen ? -1 : 0} value={messageSearch} onChange={e => setMessageSearch(e.target.value)} placeholder="Search this conversation…" className="h-9 min-w-0 flex-1"/>{messageSearch && <span className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground">{filteredMessages.length} found</span>}<Button type="button" size="icon" variant="ghost" aria-label="Close message search" className="h-8 w-8 shrink-0" onClick={() => { setMessageSearch(""); onCloseSearch?.(); }}><X className="h-4 w-4"/></Button></div>{nextConfirmedMeeting && <div role="status" aria-live="polite" className={`mt-3 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 text-xs ${new Date(nextConfirmedMeeting.starts_at).getTime() - meetingClock <= 15 * 60 * 1000 ? "border-emerald-500/40 bg-emerald-500/10" : "border-line bg-card"}`}><CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground"/><span className="min-w-0 flex-1"><strong>{new Date(nextConfirmedMeeting.starts_at).getTime() - meetingClock <= 0 ? "Meeting is underway:" : new Date(nextConfirmedMeeting.starts_at).getTime() <= meetingClock + 15 * 60 * 1000 ? "Meeting starting soon:" : "Upcoming meeting:"}</strong> {nextConfirmedMeeting.title} · {formatDate(nextConfirmedMeeting.starts_at)}{new Date(nextConfirmedMeeting.starts_at).getTime() > meetingClock ? " · In " + Math.max(1, Math.ceil((new Date(nextConfirmedMeeting.starts_at).getTime() - meetingClock) / 60000)) + " min" : ""}</span><a href={nextConfirmedMeeting.meeting_url ?? undefined} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">Join call</a></div>}{messagePins.length > 0 && !messageSearch && <div className="sticky top-0 z-20 mb-2 flex min-w-0 items-center gap-2 rounded-xl border border-line bg-card/95 px-3 py-2 shadow-sm backdrop-blur-xl"><Pin className="h-3.5 w-3.5 shrink-0 text-muted-foreground"/><button type="button" onClick={() => { const pin = messagePins[activePinnedMessageIndex % messagePins.length]; if (pin) jumpToMessage(pin.message_id); }} className="min-w-0 flex-1 truncate text-left text-xs font-medium">{(() => { const pin = messagePins[activePinnedMessageIndex % messagePins.length]; const pinned = pin ? messages.find(item => item.id === pin.message_id) : null; return pinned?.body || "Pinned message"; })()}</button>{messagePins.length > 1 && <button type="button" onClick={() => setActivePinnedMessageIndex(index => (index + 1) % messagePins.length)} aria-label="Next pinned message" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><ArrowRight className="h-3.5 w-3.5"/></button>}<button type="button" disabled={!!messageActionBusy} onClick={() => { const pin = messagePins[activePinnedMessageIndex % messagePins.length]; const target = pin && messages.find(item => item.id === pin.message_id); if (target) void manageMessage(target, "unpin"); }} aria-label="Unpin this message" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="h-3.5 w-3.5"/></button></div>}<div ref={messageListRef} onScroll={event => { const element = event.currentTarget; const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 80; shouldStickToBottomRef.current = atBottom; setShowJumpToLatest(!atBottom); }} className={`connect-message-list mt-2 space-y-3 overscroll-contain overflow-y-auto rounded-xl bg-muted/30 p-2 sm:p-3 ${inbox ? "min-h-0 flex-1 pb-3" : "min-h-[16rem] max-h-[26rem]"}`} aria-live="polite" aria-relevant="additions text">{hasOlderMessages && !messageSearch && <div className="flex justify-center py-2"><Button type="button" size="sm" variant="outline" disabled={loadingOlderMessages} onClick={() => void loadOlderMessages()}>{loadingOlderMessages ? "Loading older messages…" : "Load older messages"}</Button></div>}<>{filteredMessages.map((message, index) => { const previous = filteredMessages[index - 1]; const next = filteredMessages[index + 1]; const day = formatDayDivider(message.created_at); const previousDay = previous ? formatDayDivider(previous.created_at) : ""; const samePreviousGroup = !!previous && previous.kind === "text" && message.kind === "text" && previous.sender_id === message.sender_id && nairobiDateKey(previous.created_at) === nairobiDateKey(message.created_at); const sameNextGroup = !!next && next.kind === "text" && message.kind === "text" && next.sender_id === message.sender_id && nairobiDateKey(next.created_at) === nairobiDateKey(message.created_at); return <div key={message.id} className={`flex flex-col ${samePreviousGroup ? "space-y-1" : "space-y-3"} ${index === filteredMessages.length - 1 ? (message.sender_id === userId ? "connect-message-enter connect-message-own" : "connect-message-enter connect-message-incoming") : ""}`}>{day !== previousDay && <div className="flex items-center gap-3 py-1"><span className="h-px flex-1 bg-border"/><span className="text-[10px] font-semibold text-muted-foreground">{day}</span><span className="h-px flex-1 bg-border"/></div>}{message.kind === "event" ? <article key={message.id} className="mx-auto w-full max-w-xl rounded-xl border border-line bg-card px-4 py-3 shadow-sm"><div className="flex items-center gap-2"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">↗</span><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Order activity</p><p className="mt-0.5 text-sm font-medium">{message.body}</p></div></div>{typeof message.metadata?.["amount"] === "number" && <p className="mt-2 text-sm font-semibold">KES {Number(message.metadata?.["amount"]).toLocaleString("en-KE")}</p>}{typeof message.metadata?.["version"] === "number" && <p className="mt-1 text-xs text-muted-foreground">Proof version {String(message.metadata?.["version"])}</p>}{typeof message.metadata?.["comment"] === "string" && message.metadata?.["comment"] && <p className="mt-2 rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">{message.metadata?.["comment"]}</p>}{typeof message.metadata?.["event_type"] === "string" && <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => { const eventType = String(message.metadata?.["event_type"]); const meetingEvent = ["meeting_requested","meeting_confirmed","meeting_cancelled","meeting_completed"].includes(eventType); const quickActionForEvent: Record<string, typeof quickAction> = { quote_sent: "quote", payment_paid: studio ? "payment" : "pay", proof_sent: studio ? "proof" : "approve", approved: studio ? "proof" : "approve", changes_requested: studio ? "proof" : "approve" }; const action = quickActionForEvent[eventType] ?? null; const target = meetingEvent ? "workroom-meetings" : action ? "workroom-quick-actions" : "workroom-activity"; if (inbox) { if (action) setQuickAction(action); window.dispatchEvent(new CustomEvent("muchera-connect-open-details", { detail: { target } })); } else document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>{String(message.metadata?.["event_type"]) === "quote_sent" ? "Review quote" : String(message.metadata?.["event_type"]) === "payment_paid" ? "View payment" : ["proof_sent","approved","changes_requested"].includes(String(message.metadata?.["event_type"])) ? "Open proof review" : ["meeting_requested","meeting_confirmed","meeting_cancelled","meeting_completed"].includes(String(message.metadata?.["event_type"])) ? "View meeting" : ["milestone_created","milestone_updated","milestone_completed"].includes(String(message.metadata?.["event_type"])) ? "View milestone" : String(message.metadata?.["event_type"]) === "completed" ? "Leave a rating" : "View project details"}</Button>}<time className="mt-2 block text-[10px] text-muted-foreground" dateTime={message.created_at}>{formatDate(message.created_at)}</time></article> : message.kind === "file" ? (() => {
            const isOwnFileMessage = message.sender_id === userId;
            const fileMimeType = String(message.metadata?.["mime_type"] ?? "").toLowerCase();
            const fileName = String(message.metadata?.["file_name"] ?? message.body.replace("Shared a file: ", ""));
            const isAudioMessage = fileMimeType.startsWith("audio/") || /\.(webm|ogg|oga|mp3|m4a|mp4|wav|aac)$/i.test(fileName);
            const fileSize = typeof message.metadata?.["size_bytes"] === "number" ? (Number(message.metadata?.["size_bytes"]) / 1024 / 1024).toFixed(1) + " MB" : "Project attachment";
            return <div key={message.id} className={`flex w-full min-w-0 ${isOwnFileMessage ? "justify-end" : "justify-start"}`}>
              <article className={`w-fit min-w-0 max-w-[82%] md:max-w-[65%] rounded-2xl border px-3 py-2 shadow-sm ${isOwnFileMessage ? "rounded-br-md border-foreground/10 bg-foreground text-background" : "rounded-bl-md border-line bg-card text-foreground"}`}>
                {isAudioMessage ? <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${isOwnFileMessage ? "bg-background/15" : "bg-muted"}`}><Mic className="h-4 w-4"/></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold">Voice message</p>
                    {failedAttachmentIds.has(message.id) ? <div className="mt-1 flex flex-wrap items-center gap-2 text-xs"><span>Voice note unavailable</span><button type="button" className="underline underline-offset-2" onClick={() => void loadVoiceNote(message)}>Try again</button></div> : voiceUrls[message.id] ? <audio controls preload="metadata" className="mt-1.5 block h-9 w-[min(15rem,55vw)] max-w-full" src={voiceUrls[message.id]} /> : <Button type="button" size="sm" variant="ghost" className={`mt-1 h-7 px-2 text-xs ${isOwnFileMessage ? "text-background hover:bg-background/15 hover:text-background" : ""}`} onClick={() => void loadVoiceNote(message)}><Mic className="mr-1.5 h-3.5 w-3.5"/>Load audio</Button>}
                    <p className={`mt-1 text-[10px] ${isOwnFileMessage ? "text-background/65" : "text-muted-foreground"}`}>{fileSize} · {formatMessageTime(message.created_at)}</p>
                  </div>
                  <Button type="button" size="icon" variant="ghost" aria-label="Download voice note" title="Download voice note" className={`h-8 w-8 shrink-0 ${isOwnFileMessage ? "text-background hover:bg-background/15 hover:text-background" : "text-muted-foreground"}`} onClick={() => { const fileId = message.metadata?.["file_id"]; if (typeof fileId !== "string") { setError("This attachment is no longer available in the project file vault."); return; } void downloadFileById(fileId); }}><Paperclip className="h-3.5 w-3.5"/></Button>
                </div> : <>
                  <p className="text-[10px] font-semibold uppercase tracking-[.14em] opacity-70">File shared</p>
                  <p className="mt-1 break-all text-sm font-medium">{fileName}</p>
                  <p className="mt-1 text-xs opacity-65">{fileSize}</p>
                  {failedAttachmentIds.has(message.id) && <p className="mt-2 text-xs">Preview unavailable</p>}
                  {fileMimeType.startsWith("image/") && (voiceUrls[message.id] ? <img src={voiceUrls[message.id]} alt={fileName || "Shared image"} className="mt-3 max-h-64 w-full rounded-lg border border-line object-contain" /> : <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void loadVoiceNote(message)}>Preview image</Button>)}
                  {fileMimeType === "application/pdf" && (voiceUrls[message.id] ? <a href={voiceUrls[message.id]} target="_blank" rel="noopener noreferrer" className="mt-3 block rounded-lg border border-line bg-muted/30 p-3 text-sm underline">Open PDF preview</a> : <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void loadVoiceNote(message)}>Preview PDF</Button>)}
                  <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => { const fileId = message.metadata?.["file_id"]; if (typeof fileId !== "string") { setError("This attachment is no longer available in the project file vault."); return; } void downloadFileById(fileId); }}><Paperclip className="mr-2 h-4 w-4"/>Download file</Button>
                  <time className="mt-2 block text-[10px] opacity-65" dateTime={message.created_at}>{formatMessageTime(message.created_at)}</time>
                </>}
              </article>
            </div>;
          })() : <article onPointerDown={event => { if (event.pointerType !== "touch" || message.kind !== "text" || message.deleted_at) return; clearReactionHold(); reactionHoldTimerRef.current = setTimeout(() => { setMessageActionMenuMessageId(message.id); triggerConnectHaptic(12); }, 480); }} onPointerUp={clearReactionHold} onPointerCancel={clearReactionHold} onPointerLeave={clearReactionHold} onContextMenu={event => { if (window.matchMedia("(pointer: coarse)").matches) { event.preventDefault(); setMessageActionMenuMessageId(message.id); } }} id={`connect-message-${message.id}`} key={message.id} className={`group relative w-fit min-w-0 max-w-[82%] ${message.sender_id === userId ? "self-end" : "self-start"} md:max-w-[65%] rounded-2xl px-3 py-2 transition-shadow ${message.sender_id === userId ? `${samePreviousGroup ? "rounded-tr-md" : ""} ${sameNextGroup ? "rounded-br-2xl" : "rounded-br-md"} bg-foreground text-background` : `${samePreviousGroup ? "rounded-tl-md" : ""} ${sameNextGroup ? "rounded-bl-2xl" : "rounded-bl-md"} border border-line bg-background`}`}> 
<button type="button" onClick={() => setReactionPickerMessageId(current => current === message.id ? null : message.id)} aria-label="Add reaction" title="Add reaction" className="absolute -top-3 right-2 z-20 hidden h-7 w-7 items-center justify-center rounded-full border border-line bg-card text-muted-foreground shadow-sm transition hover:bg-muted group-hover:flex group-focus-within:flex"><SmilePlus className="h-4 w-4"/></button>
{!message.deleted_at && reactionPickerMessageId === message.id && <div role="group" aria-label="Choose a reaction" className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-1/2 z-[80] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-card p-1.5 shadow-2xl">{reactionChoices.map(choice => <button key={choice} type="button" disabled={reactionBusyKeys.has(message.id)} onClick={() => void toggleMessageReaction(message.id, choice)} aria-label={`React with ${choice}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-lg transition hover:scale-125 hover:bg-muted active:scale-95 disabled:opacity-50">{choice}</button>)}</div>}{!message.deleted_at && messageActionMenuMessageId === message.id && <div role="group" aria-label="Message actions" className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-1/2 z-[85] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-2xl border border-line bg-card p-2 shadow-2xl"><div className="flex w-full items-center justify-center gap-1 border-b border-line pb-1">{reactionChoices.map(choice => <button key={choice} type="button" disabled={reactionBusyKeys.has(message.id)} onClick={() => { setMessageActionMenuMessageId(null); void toggleMessageReaction(message.id, choice); }} aria-label={`React with ${choice}`} className="grid h-9 w-9 place-items-center rounded-full text-lg transition active:scale-90 hover:bg-muted">{choice}</button>)}</div><button type="button" onClick={() => { setReplyTo(message); setMessageActionMenuMessageId(null); document.getElementById("workroom-message")?.focus(); }} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium hover:bg-muted"><Reply className="h-3.5 w-3.5"/>Reply</button>{message.kind === "text" && !message.deleted_at && <button type="button" disabled={!!messageActionBusy} onClick={() => { void manageMessage(message, messagePins.some(pin => pin.message_id === message.id) ? "unpin" : "pin"); setMessageActionMenuMessageId(null); }} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium hover:bg-muted"><Pin className="h-3.5 w-3.5"/>{messagePins.some(pin => pin.message_id === message.id) ? "Unpin" : "Pin"}</button>}{message.sender_id === userId && !message.deleted_at && message.kind === "text" && canEditProjectMessage(message.created_at) && <button type="button" disabled={!!messageActionBusy} onClick={() => { void manageMessage(message, "edit"); setMessageActionMenuMessageId(null); }} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium hover:bg-muted">Edit</button>}{message.sender_id === userId && !message.deleted_at && message.kind === "text" && Date.now() - new Date(message.created_at).getTime() <= 15 * 60 * 1000 && <button type="button" disabled={!!messageActionBusy} onClick={() => { void manageMessage(message, "delete"); setMessageActionMenuMessageId(null); }} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-destructive hover:bg-muted">Delete</button>}<button type="button" onClick={() => setMessageActionMenuMessageId(null)} aria-label="Close message actions" className="grid h-9 w-9 place-items-center rounded-xl text-muted-foreground hover:bg-muted"><X className="h-3.5 w-3.5"/></button></div>}

{(() => { const quoted = message.metadata?.["reply_to"] as { message_id?: string; sender_id?: string; body?: string } | undefined; return quoted?.message_id ? <button type="button" onClick={() => jumpToMessage(quoted.message_id!)} className={`mb-2 block w-full min-w-0 rounded-lg border-l-[3px] px-2.5 py-1.5 text-left ${message.sender_id === userId ? "border-background/60 bg-background/10" : "border-foreground/25 bg-muted/70"}`}><span className="block text-[10px] font-semibold opacity-75">{quoted.sender_id === userId ? "You" : studio ? "Client" : "Muchera Origin"}</span><span className="block truncate text-xs opacity-90">{quoted.body || "Original message"}</span></button> : null; })()}
{message.sender_id !== userId && !samePreviousGroup && <p className="mb-0.5 text-[10px] font-semibold opacity-65">{studio ? "Client" : "Muchera Origin"}</p>}
<div className={`flex min-w-0 flex-col ${message.sender_id === userId ? "items-end" : "items-start"}`}><p className="min-w-0 max-w-full whitespace-pre-wrap break-words text-sm leading-5">{message.deleted_at ? "This message was deleted." : message.body}</p><div className="mt-1 flex w-full items-center justify-between gap-3"><time className={`max-w-full text-[10px] leading-4 ${message.sender_id === userId ? `text-right ${readMessageIds.has(message.id) ? "text-teal-400" : "text-background/65"}` : "text-left text-muted-foreground"}`} dateTime={message.created_at}>{formatMessageTime(message.created_at)}{message.edited_at ? " · Edited" : ""}{message.sender_id === userId ? message.deliveryStatus === "sending" ? " · …" : message.deliveryStatus === "failed" ? " · !" : readMessageIds.has(message.id) ? " · ✓✓" : " · ✓" : ""}{message.sender_id === userId && readMessageIds.has(message.id) && <span className="sr-only"> Seen</span>}{messagePins.some(pin => pin.message_id === message.id) && <Pin className="ml-1 inline h-2.5 w-2.5 align-[-1px] opacity-70" aria-label="Pinned message"/>}</time>{message.sender_id === userId && message.deliveryStatus === "failed" && <button type="button" onClick={() => void retryFailedMessage(message)} className="shrink-0 text-[10px] font-semibold underline underline-offset-2 disabled:opacity-50">Retry</button>}<button type="button" onClick={() => setMessageActionMenuMessageId(message.id)} aria-label="More message actions" title="Message actions" className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-75 transition hover:bg-black/10 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 ${message.sender_id === userId ? "text-background/75" : "text-muted-foreground"}`}><MoreHorizontal className="h-3.5 w-3.5"/></button></div></div>{(() => { const grouped = reactionChoices.map(choice => ({ choice, count: messageReactions.filter(item => item.message_id === message.id && item.reaction === choice).length, mine: messageReactions.some(item => item.message_id === message.id && item.user_id === userId && item.reaction === choice) })).filter(item => item.count > 0); return grouped.length ? <div className={`relative mt-1 flex max-w-full flex-wrap gap-1 ${message.sender_id === userId ? "justify-end" : "justify-start"}`}>{grouped.map(item => <button key={item.choice} type="button" disabled={reactionBusyKeys.has(message.id)} onClick={() => void toggleMessageReaction(message.id, item.choice)} aria-label={`${item.choice}, ${item.count} reactions${item.mine ? ", selected by you" : ""}`} aria-pressed={item.mine} className={`inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-[11px] shadow-sm transition active:scale-95 ${item.mine ? "border-foreground/30 bg-foreground text-background" : "border-line bg-card text-foreground"}`}><span>{item.choice}</span>{item.count > 1 && <span className="text-[9px] tabular-nums opacity-75">{item.count}</span>}</button>)}</div> : null; })()}</article>}</div>; })}{filteredMessages.length === 0 && (<p className="py-8 text-center text-sm text-muted-foreground">{messageSearch ? "No messages match your search." : "No messages yet. Start a private conversation with the studio here."}</p>)}</></div>{showJumpToLatest && <button type="button" onClick={() => { shouldStickToBottomRef.current = true; const list = messageListRef.current; if (list) list.scrollTo({ top: list.scrollHeight, behavior: "smooth" }); setShowJumpToLatest(false); }} className="mt-2 self-center rounded-full border border-line bg-card px-3 py-1.5 text-xs font-medium shadow-sm">Jump to latest ↓</button>}{uploadingFileName && <div className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-muted/60 px-3 py-2 text-xs" role="status" aria-live="polite"><span className="h-2 w-2 animate-pulse rounded-full bg-primary"/><span className="min-w-0 flex-1 truncate">Uploading {uploadingFileName}</span><span className="shrink-0 text-muted-foreground">Please keep this chat open</span></div>}<form onSubmit={sendMessage} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void uploadFile(event.dataTransfer.files?.[0]); }} className={`connect-message-composer ${inbox ? "sticky bottom-0 z-20 mt-2 mx-auto w-full max-w-3xl shrink-0 rounded-2xl border border-line bg-card/95 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black/15 backdrop-blur-xl lg:mt-2 lg:w-full lg:max-w-none lg:rounded-[1.6rem] lg:shadow-lg" : "sticky bottom-0 z-20 mt-2 shrink-0 rounded-[1.6rem] border border-line bg-card/95 p-2 shadow-lg shadow-black/5 backdrop-blur-xl"} sm:p-2.5` }>
           {otherTyping && <div className="mt-2 flex items-center gap-2 px-2" aria-live="polite" aria-label={studio ? "Client is typing" : "Muchera studio is typing"}><span className="rounded-2xl rounded-bl-md border border-line bg-background px-3 py-2"><span className="connect-typing-dots"><i /><i /><i /></span></span><span className="text-[10px] text-muted-foreground">{studio ? "Client" : "Muchera studio"} is typing</span></div>}
          {replyTo && <div className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-muted/60 px-3 py-2"><span className="h-8 w-1 shrink-0 rounded-full bg-teal-600"/><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold text-teal-700">Replying to {replyTo.sender_id === userId ? "yourself" : studio ? "client" : "Muchera Origin"}</p><p className="truncate text-xs text-muted-foreground">{replyTo.body || (replyTo.kind === "file" ? "Attachment" : "Message")}</p></div><Button type="button" size="icon" variant="ghost" aria-label="Cancel reply" className="h-7 w-7 shrink-0" onClick={() => setReplyTo(null)}><X className="h-4 w-4"/></Button></div>}
          {quickRepliesOpen && !body.trim() && <div className="connect-quick-replies-enter mb-2 flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-line bg-card px-2 py-1.5 shadow-lg overscroll-x-contain">{(studio ? ["Thanks for the update — we’re on it.","Your proof is ready for review.","We’ll share the next update shortly."] : ["Any update?","Approved for print.","Please confirm pickup time."]).map(reply => <Button key={reply} type="button" size="sm" variant="outline" className="h-8 shrink-0 rounded-full px-3 text-[11px]" onClick={() => { handleMessageChange(reply); setQuickRepliesOpen(false); }}>{reply}</Button>)}</div>}
          <div className="flex min-w-0 items-end gap-1.5 sm:gap-2">
            {isRecording ? <>
              <Button type="button" size="icon" variant="ghost" aria-label="Cancel recording" title="Cancel recording" className="h-10 w-10 shrink-0 rounded-full text-muted-foreground" onClick={() => { recordingChunksRef.current = []; stopVoiceRecording(); }}><X className="h-5 w-5"/></Button>
              <div className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted/60 px-3" role="status" aria-live="polite"><span className="relative h-2.5 w-2.5 shrink-0"><span className="absolute inset-0 animate-ping rounded-full bg-red-500/60"/><span className="absolute inset-[2px] rounded-full bg-red-500"/></span><span className="shrink-0 text-xs font-medium tabular-nums">{Math.floor(recordingSeconds / 60).toString().padStart(2, "0")}:{(recordingSeconds % 60).toString().padStart(2, "0")}</span><span className="flex h-6 min-w-0 flex-1 items-center justify-center gap-1 overflow-hidden" aria-label="Recording waveform" role="img">{[0.35,0.65,0.9,0.5,1,0.7,0.4,0.8,0.55,0.95,0.45,0.75,0.3,0.85].map((scale,index) => <span key={index} className="w-1 shrink-0 rounded-full bg-red-500/80 transition-[height] duration-100" style={{height: `${Math.max(4, Math.round(4 + recordingLevel * scale / 3))}px`}} />)}</span><span className="hidden shrink-0 text-[11px] text-muted-foreground sm:inline">Recording</span></div>
              <Button type="button" size="icon" aria-label="Finish recording" title="Finish recording" className="h-10 w-10 shrink-0 rounded-full" onClick={stopVoiceRecording}><Square className="h-4 w-4"/></Button>
            </> : voiceNote ? <>
              <Button type="button" size="icon" variant="ghost" aria-label="Discard voice note" title="Discard voice note" className="h-10 w-10 shrink-0 rounded-full text-muted-foreground" disabled={busy} onClick={() => { setVoiceNote(null); setVoicePreviewUrl(""); }}><X className="h-5 w-5"/></Button>
              <div className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted/60 px-2"><audio controls preload="metadata" src={voicePreviewUrl} className="h-9 min-w-0 flex-1"/><Button type="button" size="icon" aria-label="Send voice note" title="Send voice note" disabled={busy} className="h-9 w-9 shrink-0 rounded-full" onClick={async () => { const uploaded = await uploadFile(voiceNote); if (uploaded) { setVoiceNote(null); setVoicePreviewUrl(""); } }}>{busy ? <span className="text-[10px]">…</span> : <Send className="h-4 w-4"/>}</Button></div>
            </> : <>
              <input id={`workroom-composer-file-${projectId}`} type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4,.docx,.xlsx,.webm,.ogg,.m4a,.mp3" disabled={busy} onChange={event => { void uploadFile(event.target.files?.[0]); event.currentTarget.value = ""; }} />
              <Button type="button" size="icon" variant="ghost" aria-label="Attach file" title="Attach a file" className="h-10 w-10 shrink-0 rounded-full text-muted-foreground" disabled={busy} onClick={() => document.getElementById(`workroom-composer-file-${projectId}`)?.click()}><Plus className="h-5 w-5"/></Button>
              <Button type="button" size="icon" variant={quickRepliesOpen ? "secondary" : "ghost"} aria-label="Quick replies" aria-expanded={quickRepliesOpen} title="Quick replies" className="h-10 w-10 shrink-0 rounded-full text-muted-foreground" disabled={!!body.trim()} onClick={() => { triggerConnectHaptic(10); setQuickRepliesOpen(value => !value); }}><Zap className="h-4 w-4"/></Button>
              <Label htmlFor="workroom-message" className="sr-only">Write a project message</Label>
              <Textarea id="workroom-message" onPaste={event => { const file = event.clipboardData.files?.[0]; if (file) { event.preventDefault(); void uploadFile(file); } }} value={body} onChange={e => { handleMessageChange(e.target.value); if (e.target.value.trim()) setQuickRepliesOpen(false); }} onKeyDown={handleMessageKeyDown} maxLength={5000} rows={Math.min(4, Math.max(1, body.length > 240 ? 4 : body.length > 110 ? 3 : body.length > 55 ? 2 : 1))} placeholder="Message…" aria-describedby="workroom-message-hint" className="max-h-32 min-h-10 min-w-0 w-full flex-1 resize-none rounded-[1.35rem] border-0 bg-muted/50 px-4 py-2.5 text-sm leading-5 shadow-none focus-visible:ring-1"/>
              {body.trim() ? <Button type="submit" size="icon" aria-label="Send message" title="Send message" className="connect-composer-action h-10 w-10 shrink-0 rounded-full" disabled={!canSend}><span className="connect-icon-in"><Send className="h-4 w-4"/></span></Button> : <Button type="button" size="icon" variant="ghost" aria-label="Record voice note" title="Record voice note" className="connect-composer-action h-10 w-10 shrink-0 rounded-full text-muted-foreground" disabled={busy} onClick={() => void startVoiceRecording()}><span className="connect-icon-in"><Mic className="h-5 w-5"/></span></Button>}
            </>}
          </div>
          <span id="workroom-message-hint" className="sr-only">{body.length > 4500 ? `${body.length}/5000 characters` : pendingMessageSends > 0 ? `Sending ${pendingMessageSends} message${pendingMessageSends === 1 ? "" : "s"}…` : "Enter to send; Shift plus Enter for a new line"}</span>
        </form></section>
      {inbox && <Dialog open={detailsOpen} onOpenChange={open => { if (!open) window.dispatchEvent(new CustomEvent("muchera-connect-close-details")); }}>
        <DialogContent className="connect-project-details-dialog box-border flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-6xl flex-col gap-4 overflow-hidden rounded-2xl border border-line bg-background p-4 shadow-2xl sm:p-6">
          <div className="shrink-0 border-b border-line pb-4 pr-10">
            <DialogTitle className="font-display text-xl sm:text-2xl">Project details</DialogTitle>
            <DialogDescription className="mt-1 text-sm">Review the project, manage the quote, meetings, files and updates.</DialogDescription>
          </div>
          <div className="connect-project-details-dialog-body min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1">
            <div className="space-y-4">

        {inbox && <section className="rounded-xl border border-line bg-card p-4"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Project summary</p><h3 className="mt-2 text-sm font-semibold">{projectTitle || "Project"}</h3><p className="mt-1 text-xs text-muted-foreground">{serviceName || "Studio service"}</p><div className="mt-3 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Status</span><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-semibold">{projectStatus || "In progress"}</span></div><p className="mt-2 text-[10px] text-muted-foreground">Reference: {projectReference || projectId}</p><p className="mt-1 text-[10px] text-muted-foreground">Contact: {participantName || (studio ? "Client" : "Muchera Origin")}</p><p className="mt-1 text-[10px] text-muted-foreground">Nairobi local time · {nairobiTime}</p><a href={`/projects/${projectId}`} className="mt-3 inline-flex text-xs font-semibold underline underline-offset-4">Open project ↗</a></section>}
        {inbox && <section id="workroom-quick-actions" className="rounded-xl border border-line bg-card p-4">
          <div className="flex items-center justify-between gap-2"><div><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Quick actions</p><p className="mt-1 text-xs text-muted-foreground">{studio ? "Move this project forward." : "Review and pay for your project."}</p></div>{quickAction && <Button type="button" size="sm" variant="ghost" onClick={() => setQuickAction(null)}>Back</Button>}</div>
          {!quickAction ? <div className="connect-project-quick-actions mt-3 grid grid-cols-1 gap-2">
            {studio ? <>
              <Button type="button" size="sm" variant="outline" className="justify-start" onClick={() => setQuickAction("quote")}>Send quote</Button>
              <Button type="button" size="sm" variant="outline" className="justify-start" onClick={() => setQuickAction("proof")}>Upload proof</Button>
              <Button type="button" size="sm" variant="outline" className="justify-start" onClick={() => setQuickAction("payment")}>Request payment</Button>
              <Button type="button" size="sm" variant="outline" className="justify-start" onClick={() => setQuickAction("status")}>Update status</Button>
            </> : <>
              <Button type="button" size="sm" variant="outline" className="justify-start" onClick={() => setQuickAction("approve")}>Approve proof</Button>
              <Button type="button" size="sm" variant="outline" className="justify-start" onClick={() => setQuickAction("pay")}>Pay now</Button>
            </>}
          </div> : <div className="mt-3 min-w-0 space-y-3">
            {quickAction === "quote" && <ProjectQuotes projectId={projectId} studio={studio} project={{ title: projectTitle ?? "Project", contact_name: participantName ?? "Client", contact_email: participantEmail ?? "", ...(paymentPreference ? { payment_preference: paymentPreference } : {}) }} />}
            {(quickAction === "proof" || quickAction === "approve") && <ProjectArtworkReview projectId={projectId} studio={studio} reviewType={serviceCatalog.find(item => item.slug === serviceSlug)?.department === "motion" ? "motion" : serviceCatalog.find(item => item.slug === serviceSlug)?.department === "printing" ? "print" : "design"} />}
            {(quickAction === "payment" || quickAction === "pay") && <><ProjectPayments projectId={projectId} studio={studio} />{studio && <p className="text-xs text-muted-foreground">The M-PESA prompt is available after the client accepts a quote. Payment is only marked paid after Safaricom confirms it.</p>}</>}
            {quickAction === "status" && <div className="space-y-3"><div><h4 className="text-sm font-semibold">Update project status</h4><p className="mt-1 text-xs text-muted-foreground">This uses the existing studio-only project update workflow.</p></div>{statusProject.isLoading ? <p className="text-xs text-muted-foreground">Loading project status…</p> : statusProject.isError ? <p role="alert" className="text-xs text-destructive">Project status could not be loaded.</p> : statusProject.data && <form className="space-y-3" onSubmit={event => { event.preventDefault(); const parsed = projectUpdateInput.safeParse({ id: projectId, status: nextProjectStatus, progress_note: statusNote, delivery_files: deliveryFiles(statusProject.data.delivery_files), payment_stage: paymentStageSchema.safeParse(statusProject.data.payment_stage).data ?? "not_agreed" }); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the project update."); return; } statusMutation.mutate(parsed.data); }}><label className="block space-y-1 text-xs font-medium">Status<select className="h-10 w-full rounded-lg border border-line bg-background px-2 text-sm" value={nextProjectStatus} onChange={event => setNextProjectStatus(event.target.value)}>{projectStatuses.map(status => <option key={status} value={status}>{projectStatusLabels[status]}</option>)}</select></label><label className="block space-y-1 text-xs font-medium">Client-visible update<textarea className="min-h-20 w-full rounded-lg border border-line bg-background p-2 text-sm" maxLength={3000} value={statusNote} onChange={event => setStatusNote(event.target.value)} placeholder="Add a short progress update…" /></label><Button type="submit" size="sm" className="w-full" disabled={statusMutation.isPending}>{statusMutation.isPending ? "Saving…" : "Save status update"}</Button>{statusMutation.isError && <p role="alert" className="text-xs text-destructive">Status update failed. Please try again.</p>}</form>}</div>}
          </div>}
        </section>}
        <section id="workroom-meetings" className="scroll-mt-24 rounded-xl border border-line bg-card p-4"><div className="flex flex-wrap items-center gap-2"><CalendarDays className="h-4 w-4"/><h3 className="font-semibold">Meetings</h3><Button type="button" size="sm" variant="outline" className="ml-auto" onClick={() => setMeetingDialogOpen(true)}><CalendarDays className="mr-2 h-4 w-4"/>Request meeting</Button></div><div className="mt-3 space-y-3">{upcoming.length ? upcoming.map(meeting => <article key={meeting.id} className="rounded-xl border border-line p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{meeting.title}</p><span className="rounded-full bg-muted px-2 py-1 text-[10px] capitalize">{meeting.status}</span></div><p className="mt-1 text-xs text-muted-foreground">{formatDate(meeting.starts_at)} · Africa/Nairobi</p>{meeting.agenda && <p className="mt-2 text-xs text-muted-foreground">{meeting.agenda}</p>}{meeting.meeting_url && meeting.status === "confirmed" && <a href={meeting.meeting_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm font-medium underline underline-offset-4"><Video className="mr-2 h-4 w-4"/>Join meeting</a>}{studio && meeting.status === "requested" && <div className="mt-3 space-y-3"><div className="space-y-1"><Label htmlFor={`meeting-provider-${meeting.id}`}>Video meeting platform</Label><select id={`meeting-provider-${meeting.id}`} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={meetingProviders[meeting.id] ?? meeting.meeting_provider ?? "zoom"} onChange={e => setMeetingProviders(v => ({ ...v, [meeting.id]: e.target.value as MeetingProvider }))}><option value="zoom">Zoom</option><option value="google_meet">Google Meet</option><option value="microsoft_teams">Microsoft Teams</option><option value="custom">Other meeting link</option></select></div>{(meetingProviders[meeting.id] ?? meeting.meeting_provider ?? "zoom") === "zoom" ? <div className="space-y-2"><p className="text-xs text-muted-foreground">Muchera will create the Zoom meeting and attach its join link automatically.</p><Button size="sm" disabled={busy} onClick={() => void createZoomMeeting(meeting.id)}><Video className="mr-2 h-4 w-4"/>Create Zoom meeting &amp; confirm</Button><div className="space-y-1"><Label htmlFor={`meeting-link-${meeting.id}`}>Or paste an existing Zoom link</Label><Input id={`meeting-link-${meeting.id}`} type="url" placeholder="https://zoom.us/j/…" value={meetingLinks[meeting.id] ?? ""} onChange={e => setMeetingLinks(v => ({ ...v, [meeting.id]: e.target.value }))} /></div></div> : <div className="space-y-2"><Label htmlFor={`meeting-link-${meeting.id}`}>{(meetingProviders[meeting.id] ?? "custom") === "google_meet" ? "Google Meet link" : (meetingProviders[meeting.id] ?? "custom") === "microsoft_teams" ? "Microsoft Teams link" : "Meeting link"}</Label><Input id={`meeting-link-${meeting.id}`} type="url" placeholder={(meetingProviders[meeting.id] ?? "custom") === "google_meet" ? "https://meet.google.com/…" : (meetingProviders[meeting.id] ?? "custom") === "microsoft_teams" ? "https://teams.microsoft.com/…" : "https://…"} value={meetingLinks[meeting.id] ?? ""} onChange={e => setMeetingLinks(v => ({ ...v, [meeting.id]: e.target.value }))} /><p className="text-xs text-muted-foreground">Paste the link created in your {((meetingProviders[meeting.id] ?? "custom") === "google_meet" ? "Google Meet" : (meetingProviders[meeting.id] ?? "custom") === "microsoft_teams" ? "Microsoft Teams" : "chosen meeting")} account. Automatic link creation for this provider is not connected yet.</p></div>}<div className="flex flex-wrap gap-2">{(meetingProviders[meeting.id] ?? meeting.meeting_provider ?? "zoom") !== "zoom" && <Button size="sm" disabled={busy} onClick={() => { const provider = meetingProviders[meeting.id] ?? meeting.meeting_provider ?? "zoom"; const link = meetingLinks[meeting.id]?.trim(); if (!link) { setError("Add the meeting link before confirming."); return; } try { const parsed = new URL(link); if (parsed.protocol !== "https:") throw new Error(); const host = parsed.hostname.toLowerCase(); const valid = provider === "google_meet" ? host === "meet.google.com" : provider === "microsoft_teams" ? host === "teams.microsoft.com" || host.endsWith(".teams.microsoft.com") || host === "teams.live.com" : true; if (!valid) { setError(provider === "google_meet" ? "Use a valid meet.google.com link." : provider === "microsoft_teams" ? "Use a valid Microsoft Teams meeting link." : "Use a secure HTTPS meeting link."); return; } } catch { setError("Enter a valid secure HTTPS meeting link."); return; } void updateMeetingStatus(meeting.id,"confirmed",link,provider); }}>Confirm meeting</Button>}{(meetingProviders[meeting.id] ?? meeting.meeting_provider ?? "zoom") === "zoom" && meetingLinks[meeting.id]?.trim() && <Button size="sm" variant="outline" disabled={busy} onClick={() => { const link = meetingLinks[meeting.id]?.trim() ?? ""; try { const parsed = new URL(link); if (parsed.protocol !== "https:" || !/(^|\.)zoom\.us$|(^|\.)zoom\.com$/i.test(parsed.hostname)) throw new Error(); } catch { setError("Use a valid secure Zoom link."); return; } void updateMeetingStatus(meeting.id,"confirmed",link,"zoom"); }}>Confirm existing Zoom link</Button>}<Button size="sm" variant="outline" disabled={busy} onClick={() => void updateMeetingStatus(meeting.id,"cancelled")}>Decline</Button></div></div>}{!studio && ["requested", "confirmed"].includes(meeting.status) && <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => { setRescheduleMeetingId(meeting.id); setTitle(meeting.title); setAgenda(meeting.agenda); setPreferredProvider(meeting.meeting_provider ?? "none"); setStartsAt(formatNairobiDateTimeInput(meeting.starts_at)); setEndsAt(formatNairobiDateTimeInput(meeting.ends_at)); setMeetingDialogOpen(true); }}>Reschedule</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => void updateMeetingStatus(meeting.id,"cancelled")}>Cancel meeting</Button></div>}</article>) : <p className="text-sm text-muted-foreground">No upcoming meetings.</p>}</div></section>
        <div id="workroom-activity" className="scroll-mt-24"><ProjectActivityTimeline projectId={projectId} /></div>
       <section id="workroom-files" className="scroll-mt-24 rounded-xl border border-line/70 bg-card p-4"><div className="flex items-center gap-2"><Paperclip className="h-4 w-4"/><h3 className="font-semibold">Shared files</h3></div><label className="mt-3 flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-muted/20 p-4 text-center hover:bg-muted/40"><FileUp className="h-5 w-5"/><span className="mt-2 text-sm font-medium">Upload a project file</span><span className="mt-1 text-xs text-muted-foreground">PDF, images, ZIP, MP4, DOCX, XLSX or audio · 20 MB max</span><input id={`workroom-file-input-${projectId}`} type="file" className="sr-only" disabled={busy} accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4,.docx,.xlsx,.webm,.ogg,.m4a,.mp3" onChange={e => { void uploadFile(e.target.files?.[0]); e.currentTarget.value = ""; }}/></label><div className="mt-3 space-y-2">{files.length ? files.map(file => <div key={file.id} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{file.file_name}</p><p className="text-[10px] text-muted-foreground">{(file.size_bytes / 1024 / 1024).toFixed(1)} MB · {formatDate(file.created_at)}</p></div><Button size="sm" variant="outline" onClick={() => void downloadFile(file)}>Download</Button></div>) : <p className="text-sm text-muted-foreground">No shared files yet.</p>}</div></section>
            </div>
          </div>
        </DialogContent>
      </Dialog>}
      <Dialog open={meetingDialogOpen} onOpenChange={open => { setMeetingDialogOpen(open); if (!open) { setRescheduleMeetingId(null); setMeetingAttachment(null); onMeetingDialogClose?.(); } }}><DialogContent className="workroom-meeting-dialog box-border max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem)] w-[calc(100vw-1rem)] max-w-[32rem] overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl p-3 sm:max-h-[90dvh] sm:w-full sm:p-6"><DialogTitle className="font-display text-xl">{rescheduleMeetingId ? "Reschedule meeting" : "Schedule a meeting"}</DialogTitle><DialogDescription className="text-sm text-muted-foreground">{rescheduleMeetingId ? "Choose a new time. Your existing meeting will be cancelled only after the replacement request is saved." : "Choose a time and tell the studio what you would like to discuss. Your request is not confirmed until the studio responds."}</DialogDescription><form onSubmit={requestMeeting} className="mt-4 space-y-3 border-t border-line pt-4"><p className="text-sm font-medium">{rescheduleMeetingId ? "Request a new video meeting time" : "Request a video meeting"}</p><div className="space-y-1"><Label htmlFor="meeting-title">Meeting title</Label><Input id="meeting-title" value={title} onChange={e => setTitle(e.target.value)} minLength={3} maxLength={140} required /></div><div className="space-y-1"><Label htmlFor="meeting-agenda">What should we discuss?</Label><Textarea id="meeting-agenda" value={agenda} onChange={e => setAgenda(e.target.value)} maxLength={2000} rows={2} placeholder="Add an agenda (optional)" /></div><div className="space-y-1"><Label htmlFor="meeting-attachment">Attach a file (optional)</Label><Input id="meeting-attachment" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4,.docx,.xlsx,.webm,.ogg,.m4a,.mp3" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (!file) { setMeetingAttachment(null); return; } if (!allowedTypes.has(file.type) || file.size < 1 || file.size > 20 * 1024 * 1024) { setError("Use a PDF, image, ZIP, MP4, DOCX, XLSX or audio file up to 20 MB."); e.currentTarget.value = ""; setMeetingAttachment(null); return; } setError(""); setMeetingAttachment(file); }} /><p className="text-xs text-muted-foreground">{meetingAttachment ? `${meetingAttachment.name} · ${(meetingAttachment.size / 1024 / 1024).toFixed(1)} MB · uploads to secure project storage` : "PDF, images, ZIP, MP4, DOCX, XLSX or audio · 20 MB maximum. The file is shared with this project."}</p></div><div className="space-y-1"><Label htmlFor="meeting-provider-preference">Preferred video platform</Label><select id="meeting-provider-preference" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={preferredProvider} onChange={e => setPreferredProvider(e.target.value as MeetingProvider | "none")}><option value="none">No preference — choose what works</option><option value="zoom">Zoom</option><option value="google_meet">Google Meet</option><option value="microsoft_teams">Microsoft Teams</option></select><p className="text-xs text-muted-foreground">This is a preference, not a confirmed booking. The studio will confirm the platform with your meeting.</p></div><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div className="min-w-0 space-y-1"><Label htmlFor="meeting-start">Starts</Label><Input id="meeting-start" type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} required /></div><div className="min-w-0 space-y-1"><Label htmlFor="meeting-end">Ends</Label><Input id="meeting-end" type="datetime-local" value={endsAt} onChange={e => setEndsAt(e.target.value)} required /></div></div><Button type="submit" className="w-full" disabled={busy}><CalendarDays className="mr-2 h-4 w-4"/>{rescheduleMeetingId ? "Send reschedule request" : "Request meeting"}</Button></form></DialogContent></Dialog>
    </div>
  </section>;
}