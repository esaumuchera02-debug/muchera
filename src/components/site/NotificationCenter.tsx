import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, ExternalLink, Volume2, VolumeX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Notice = { id: string; title: string; message: string; href: string; created_at: string; read_at: string | null };

export function NotificationCenter() {
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const newestNoticeId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => { if (active) setUserId(data.user?.id ?? null); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      newestNoticeId.current = null;
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [qc]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${userId}`,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["notifications", userId] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);

  const notices = useQuery({
    queryKey: ["notifications", userId],
    enabled: !!userId,
    queryFn: async (): Promise<Notice[]> => {
      const { data, error } = await (supabase as any).from("notifications")
        .select("id,title,message,href,created_at,read_at")
        .eq("recipient_user_id", userId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(30);
      if (error) throw error;
      return (data ?? []) as Notice[];
    },
    refetchInterval: 20000,
  });

  function playNotificationSound() {
    const context = audioContext.current;
    if (!context || context.state !== "running") return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, context.currentTime);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.24);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
  }

  useEffect(() => {
    const latest = notices.data?.[0];
    if (!latest) return;
    if (newestNoticeId.current === null) {
      newestNoticeId.current = latest.id;
      return;
    }
    if (newestNoticeId.current !== latest.id) {
      newestNoticeId.current = latest.id;
      if (!latest.read_at && soundEnabled) playNotificationSound();
    }
  }, [notices.data, soundEnabled]);

  function toggleSound() {
    if (soundEnabled) {
      setSoundEnabled(false);
      return;
    }
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    const context = audioContext.current ?? new AudioContextClass();
    audioContext.current = context;
    void context.resume().then(() => {
      setSoundEnabled(true);
      playNotificationSound();
    });
  }

  if (!userId) return null;
  const rows = notices.data ?? [];
  const unread = rows.filter(row => !row.read_at).length;
  async function markRead(id: string) {
    await (supabase as any).from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("recipient_user_id", userId);
    await qc.invalidateQueries({ queryKey: ["notifications", userId] });
  }
  async function markAllRead() {
    await (supabase as any).from("notifications").update({ read_at: new Date().toISOString() }).eq("recipient_user_id", userId).is("read_at", null);
    await qc.invalidateQueries({ queryKey: ["notifications", userId] });
  }
  return <div className="fixed right-4 top-20 z-[80]">
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative h-11 w-11 rounded-full border-line bg-background shadow-md" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{unread > 9 ? "9+" : unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b p-4">
          <div><p className="font-semibold">Notifications</p><p className="text-xs text-muted-foreground">{unread ? `${unread} unread` : "You're all caught up"}</p></div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={toggleSound} aria-label={soundEnabled ? "Turn notification sound off" : "Turn notification sound on"} title={soundEnabled ? "Sound on" : "Turn sound on"}>
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="sm" disabled={!unread} onClick={() => void markAllRead()}><CheckCheck className="mr-1 h-4 w-4" />Read all</Button>
          </div>
        </div>
        <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
          {notices.isLoading ? <p className="p-5 text-sm text-muted-foreground">Loading notifications…</p> : notices.isError ? <p className="p-5 text-sm text-destructive">Notifications could not be loaded.</p> : rows.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">Project updates and important activity will appear here.</p> : rows.map(row => <div key={row.id} className={`border-b p-4 last:border-0 ${row.read_at ? "" : "bg-muted/40"}`}>
            <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{row.title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{row.message}</p><p className="mt-2 text-[10px] text-muted-foreground">{new Date(row.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}</p><Link to={row.href as any} onClick={() => { if (!row.read_at) void markRead(row.id); setOpen(false); }} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></Link></div>{!row.read_at && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}</div>
          </div>)}
        </div>
      </PopoverContent>
    </Popover>
  </div>;
}
