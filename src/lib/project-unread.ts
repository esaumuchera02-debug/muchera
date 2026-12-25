import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { projectsQuery } from "@/lib/projects";

/** Live unread-message total for the signed-in client's Muchera Connect inbox. */
export function useUnreadProjectMessageCount() {
  const projects = useQuery(projectsQuery());
  const projectIds = useMemo(() => (projects.data ?? []).map(project => project.id), [projects.data]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    if (!projectIds.length) {
      setCount(0);
      return;
    }

    const load = async () => {
      const [{ data: authData }, { data: messages, error }] = await Promise.all([
        supabase.auth.getUser(),
        (supabase as any)
          .from("project_messages")
          .select("id,sender_id")
          .in("project_id", projectIds)
          .order("created_at", { ascending: false })
          .limit(500),
      ]);
      if (!active || error || !authData.user) return;
      const incoming = (messages ?? []).filter((message: { id: string; sender_id: string }) => message.sender_id !== authData.user!.id);
      if (!incoming.length) {
        setCount(0);
        return;
      }
      const { data: receipts, error: receiptError } = await (supabase as any)
        .from("project_message_reads")
        .select("message_id")
        .eq("reader_id", authData.user.id)
        .in("message_id", incoming.map((message: { id: string }) => message.id));
      if (!active || receiptError) return;
      const readIds = new Set((receipts ?? []).map((receipt: { message_id: string }) => receipt.message_id));
      setCount(incoming.reduce((total: number, message: { id: string }) => total + (readIds.has(message.id) ? 0 : 1), 0));
    };

    void load();
    const channel = supabase
      .channel("client-unread-message-badge")
      .on("postgres_changes", { event: "*", schema: "public", table: "project_messages" }, () => { void load(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "project_message_reads" }, () => { void load(); })
      .subscribe();
    const refresh = window.setInterval(() => { void load(); }, 30000);
    return () => {
      active = false;
      window.clearInterval(refresh);
      void supabase.removeChannel(channel);
    };
  }, [projectIds]);

  return count;
}
