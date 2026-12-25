import { useQuery } from "@tanstack/react-query";
import { Mail, MessageSquareText, LifeBuoy } from "lucide-react";
import { AdminEnquiries } from "@/components/site/AdminEnquiries";
import { AdminSupportTickets } from "@/components/site/AdminSupportTickets";
import { MucheraConnectInbox } from "@/components/site/MucheraConnectInbox";
import { supabase } from "@/integrations/supabase/client";

type EnquiryProps = Parameters<typeof AdminEnquiries>[0];
type InboxSection = "messages" | "enquiries" | "support";

export function AdminUnifiedInbox({ activeSection, onSectionChange, enquiryProps }: {
  activeSection: InboxSection;
  onSectionChange: (section: InboxSection) => void;
  enquiryProps: EnquiryProps;
}) {
  const supportCounts = useQuery({
    queryKey: ["admin-support-ticket-counts"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("client_support_tickets").select("status").limit(500);
      if (error) throw error;
      return (data ?? []) as { status: string }[];
    },
    refetchInterval: 30000,
  });
  const supportOpen = supportCounts.data?.filter(row => ["open", "in_progress"].includes(row.status)).length ?? 0;
  const items = [
    { id: "messages" as const, label: "Messages", icon: MessageSquareText, count: undefined },
    { id: "enquiries" as const, label: "Enquiries", icon: Mail, count: enquiryProps.enquiries.filter(row => row.status === "new").length },
    { id: "support" as const, label: "Support", icon: LifeBuoy, count: supportOpen },
  ];
  return <section className="min-w-0 space-y-5" aria-label="Unified studio inbox">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">ONE PLACE FOR EVERY CONVERSATION</p><h2 className="mt-1 font-display text-3xl">Inbox</h2><p className="mt-1 text-sm text-muted-foreground">Project chats, new work requests and customer support.</p></div>
      <div className="text-xs text-muted-foreground">Messages · Enquiries · Support</div>
    </header>
    <nav aria-label="Inbox categories" className="flex gap-2 overflow-x-auto rounded-2xl border border-line bg-card p-1.5">
      {items.map(({ id, label, icon: Icon, count }) => <button key={id} type="button" onClick={() => onSectionChange(id)} aria-current={activeSection === id ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${activeSection === id ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
        <Icon className="h-4 w-4" />{label}{count !== undefined && count > 0 && <span className={`rounded-full px-2 py-0.5 text-[10px] ${activeSection === id ? "bg-background/15 text-background" : "bg-muted text-foreground"}`}>{count}</span>}
      </button>)}
    </nav>
    <div className="min-w-0" role="tabpanel" aria-label={items.find(item => item.id === activeSection)?.label}>
      {activeSection === "messages" && <MucheraConnectInbox studio />}
      {activeSection === "enquiries" && <AdminEnquiries {...enquiryProps} />}
      {activeSection === "support" && <AdminSupportTickets />}
    </div>
  </section>;
}
