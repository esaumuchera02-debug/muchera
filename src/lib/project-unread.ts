import { useEffect, useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { projectsQuery } from "@/lib/projects";

/** Live unread-message total for the signed-in client's Muchera Connect inbox. */
export function useUnreadProjectMessageCount(studio = false) {
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const projects = useQuery(projectsQuery(studio));
  const projectIds = useMemo(() => (projects.data ?? []).map(project => project.id), [projects.data]);
  // Depend on the stable IDs, not the array identity returned by React Query.
  const projectIdsKey = projectIds.join("|");
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    const ids = projectIdsKey ? projectIdsKey.split("|") : [];
    if (!ids.length) {
      setCount(0);
      return;
    }

    const load = async () => {
      const { data: authData } = await supabase.auth.getUser();
      if (!active || !authData.user) return;
      const userId = authData.user.id;
      let unreadTotal = 0;

      // Page each project independently so no busy project or global 500-row
      // limit can hide unread messages in quieter projects.
      for (const projectId of ids) {
        const incomingIds: string[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await (supabase as any)
            .from("project_messages")
            .select("id,sender_id")
            .eq("project_id", projectId)
            .neq("sender_id", userId)
            .order("created_at", { ascending: true })
            .range(offset, offset + 999);
          if (!active || error) return;
          const page = (data ?? []) as Array<{ id: string; sender_id: string }>;
          incomingIds.push(...page.map(message => message.id));
          if (page.length < 1000) break;
        }

        for (let offset = 0; offset < incomingIds.length; offset += 500) {
          const batch = incomingIds.slice(offset, offset + 500);
          if (!batch.length) continue;
          const { data: receipts, error } = await (supabase as any)
            .from("project_message_reads")
            .select("message_id")
            .eq("reader_id", userId)
            .in("message_id", batch);
          if (!active || error) return;
          const readIds = new Set((receipts ?? []).map((receipt: { message_id: string }) => receipt.message_id));
          unreadTotal += batch.reduce((total, id) => total + (readIds.has(id) ? 0 : 1), 0);
        }
      }
      if (active) setCount(unreadTotal);
    };

    void load();
    const channel = supabase
      .channel(`${studio ? "studio" : "client"}-unread-message-badge-${instanceId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "project_messages" }, () => { void load(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "project_message_reads" }, () => { void load(); })
      .subscribe();
    const refresh = window.setInterval(() => { void load(); }, 30000);
    return () => {
      active = false;
      window.clearInterval(refresh);
      void supabase.removeChannel(channel);
    };
  }, [projectIdsKey, studio, instanceId]);

  return count;
}
