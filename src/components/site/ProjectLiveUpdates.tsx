import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function ProjectLiveUpdates() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ id: string; time: Date } | null>(null);
  const topics = useQuery({
    queryKey: ["project-live-topics"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return [];
      const { data, error } = await supabase.from("client_projects").select("id").order("updated_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
  const ids = (topics.data ?? []).map(project => project.id);
  const key = ids.join(",");
  useEffect(() => {
    if (!ids.length) return;
    const channels = ids.map(id => supabase.channel(`project-live-${id}`, { config: { private: true } }).on("broadcast", { event: "project-updated" }, () => {
      setNotice({ id, time: new Date() });
      void qc.invalidateQueries({ queryKey: ["project", id] });
      void qc.invalidateQueries({ queryKey: ["projects"] });
    }).subscribe());
    return () => { for (const channel of channels) void supabase.removeChannel(channel); };
    // The joined IDs are the stable subscription identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, qc]);
  if (!notice) return null;
  return <aside role="status" aria-live="polite" className="fixed bottom-24 left-5 z-50 max-w-[calc(100vw-2.5rem)] rounded-xl border border-line bg-paper p-4 shadow-soft sm:max-w-sm">
    <div className="flex items-start gap-3"><div><p className="text-sm font-semibold">New studio update</p><p className="mt-1 text-xs text-muted-foreground">Received {notice.time.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}. Your project timeline has been refreshed.</p><Button asChild variant="brand" size="pill" className="mt-3"><Link to="/projects/$project" params={{ project: notice.id }}>View update<ArrowUpRight /></Link></Button></div><Button variant="ghost" size="icon" aria-label="Dismiss update notification" onClick={() => setNotice(null)}><X /></Button></div>
  </aside>;
}
