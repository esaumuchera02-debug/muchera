import { useEffect, useId, useMemo, useRef, useState } from "react";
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
  const unreadMessageIdsRef = useRef<Set<string>>(new Set());
  const userIdRef = useRef("");

  useEffect(() => {
    let active = true;
    const ids = projectIdsKey ? projectIdsKey.split("|") : [];
    if (!ids.length) {
      setCount(0);
      return;
    }

    let localUpdateVersion = 0;
    const load = async () => {
      const versionAtStart = localUpdateVersion;
      const { data: authData } = await supabase.auth.getUser();
      if (!active || !authData.user) return;
      const userId = authData.user.id;
      userIdRef.current = userId;
      let unreadTotal = 0;
      const nextUnreadIds = new Set<string>();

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
          for (const id of batch) if (!readIds.has(id)) nextUnreadIds.add(id);
          unreadTotal += batch.reduce((total, id) => total + (readIds.has(id) ? 0 : 1), 0);
        }
      }
      if (active && versionAtStart !== localUpdateVersion) {
        void load();
        return;
      }
      if (active) {
        unreadMessageIdsRef.current = nextUnreadIds;
        setCount(unreadTotal);
      }
    };

    void load();
    const onMessageUpdate = (event: Event) => {
      const message = (event as CustomEvent<{ id?: string; project_id?: string; sender_id?: string }>).detail;
      if (!message?.id || !message.project_id || !ids.includes(message.project_id) || message.sender_id === userIdRef.current) return;
      if (unreadMessageIdsRef.current.has(message.id)) return;
      unreadMessageIdsRef.current.add(message.id);
      localUpdateVersion += 1;
      setCount(value => value + 1);
      void load();
    };
    const onMessageRead = (event: Event) => {
      const detail = (event as CustomEvent<{ project_id?: string; message_id?: string }>).detail;
      if (!detail?.project_id || !detail.message_id || !ids.includes(detail.project_id)) return;
      if (unreadMessageIdsRef.current.delete(detail.message_id)) {
        localUpdateVersion += 1;
        setCount(value => Math.max(0, value - 1));
        void load();
      } else void load();
    };
    window.addEventListener("muchera-connect-message-updated", onMessageUpdate);
    window.addEventListener("muchera-connect-message-read", onMessageRead);
    const channel = supabase
      .channel(`${studio ? "studio" : "client"}-unread-message-badge-${instanceId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "project_messages" }, (payload: { new?: { project_id?: string }; old?: { project_id?: string } }) => {
        const row = payload.new?.project_id ? payload.new : payload.old;
        if (row?.project_id && ids.includes(row.project_id)) void load();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "project_message_reads" }, (payload: { new?: { message_id?: string }; old?: { message_id?: string } }) => {
        const receipt = payload.new?.message_id ? payload.new : payload.old;
        if (receipt?.message_id && unreadMessageIdsRef.current.has(receipt.message_id)) void load();
      })
      .subscribe();
    const refresh = window.setInterval(() => { void load(); }, 30000);
    return () => {
      active = false;
      window.clearInterval(refresh);
      window.removeEventListener("muchera-connect-message-updated", onMessageUpdate);
      window.removeEventListener("muchera-connect-message-read", onMessageRead);
      void supabase.removeChannel(channel);
    };
  }, [projectIdsKey, studio, instanceId]);

  return count;
}
