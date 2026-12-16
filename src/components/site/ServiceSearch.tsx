import { useNavigate } from "@tanstack/react-router";
import { Search, FileText, FolderOpen, CircleHelp, ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { departments, type DepartmentKey } from "@/lib/departments";
import { serviceCatalog, type StudioService } from "@/lib/service-catalog";
import { matchesService } from "@/lib/service-search";
import { supabase } from "@/integrations/supabase/client";

const order: DepartmentKey[] = ["design", "printing", "motion"];
const helpItems = [
  { title: "How to place a print order", detail: "Choose a print service, configure quantity and finish, then checkout.", terms: "printing order checkout print studio", action: "printing" },
  { title: "How project briefs work", detail: "Submit a brief and the studio confirms scope, pricing and timing.", terms: "project brief design quote", action: "new" },
  { title: "Payments and M-PESA", detail: "Review your quote or print order and complete the secure M-PESA prompt.", terms: "payment mpesa pay stk invoice", action: "invoices" },
  { title: "Artwork and file requirements", detail: "Upload artwork at checkout or share a version for approval in your project.", terms: "artwork file upload pdf png approval", action: "files" },
  { title: "Delivery and collection", detail: "Choose available fulfilment options during print checkout.", terms: "delivery collection pickup", action: "printing" },
];
type OrderResult = { order_id: string; order_number: string; status: string; created_at: string; total_amount: number };

export function ServiceSearch({ className, onNavigate, compact = false }: { className?: string; onNavigate?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const navigate = useNavigate();
  const term = query.trim();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen(o => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void supabase.auth.getUser().then(({ data }) => { if (active) setUserId(data.user?.id ?? null); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [open]);
  const results = useMemo(() => serviceCatalog.filter(s => matchesService(s, term)), [term]);
  const helpResults = useMemo(() => helpItems.filter(item => !term || `${item.title} ${item.detail} ${item.terms}`.toLowerCase().includes(term.toLowerCase())), [term]);
  const projects = useQuery({
    queryKey: ["universal-search-projects", userId, term],
    enabled: open && !!userId && term.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.from("client_projects").select("id,title,status,updated_at").eq("user_id", userId!).ilike("title", `%${term.replace(/[,%]/g, "")}%`).order("updated_at", { ascending: false }).limit(8);
      if (error) throw error;
      return data ?? [];
    },
  });
  const printOrders = useQuery({
    queryKey: ["universal-search-print-orders", userId, term],
    enabled: open && !!userId && term.length >= 2,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("search_my_print_orders", { p_term: term });
      if (error) throw error;
      return (data ?? []) as OrderResult[];
    },
  });
  const close = () => { setOpen(false); setQuery(""); onNavigate?.(); };
  const go = (service: StudioService) => {
    close();
    const params = { service: service.slug };
    if (service.department === "design") void navigate({ to: "/services/design/$service", params });
    else if (service.department === "printing") void navigate({ to: "/services/printing/$service", params });
    else void navigate({ to: "/services/motion/$service", params });
  };
  const goHelp = (action: string) => {
    close();
    if (action === "printing") void navigate({ to: "/services/printing" });
    else if (action === "new") void navigate({ to: "/projects", search: { tab: "new" } });
    else if (action === "invoices") void navigate({ to: "/projects", search: { tab: "invoices" } });
    else void navigate({ to: "/projects", search: { tab: "files" } });
  };
  const money = (amount: number) => `KES ${Number(amount).toLocaleString("en-KE")}`;
  return <>
    <Button type="button" variant="outline" size={compact ? "icon" : "default"} aria-label="Search Muchera" title="Search Muchera (Ctrl K)" onClick={() => setOpen(true)} className={`${compact ? "h-10 w-10 rounded-full p-0" : "h-11 gap-2 rounded-full px-4"} border-line text-muted-foreground ${className ?? ""}`}>
      <Search className="h-4 w-4" />{!compact && <span>Search Muchera</span>}
    </Button>
    <Dialog open={open} onOpenChange={value => { setOpen(value); if (!value) setQuery(""); }}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Search Muchera</DialogTitle>
        <DialogDescription className="sr-only">Search services, help, your projects and print order references.</DialogDescription>
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search services, projects, order number or help…" />
          <CommandList className="max-h-[65vh]">
            <CommandEmpty>No matching results. Try a service name or order reference.</CommandEmpty>
            {order.map(dep => {
              const items = results.filter(s => s.department === dep);
              if (!items.length) return null;
              return <CommandGroup key={dep} heading={departments[dep].name}>
                {items.slice(0, 8).map(s => <CommandItem key={`${dep}-${s.slug}`} value={`${dep}-${s.slug}`} onSelect={() => go(s)}>
                  <span className="min-w-0"><span className="block truncate text-ink">{s.name}</span><span className="block truncate text-xs text-muted-foreground">{s.description}</span></span><ArrowUpRight className="ml-auto h-4 w-4 shrink-0" />
                </CommandItem>)}
              </CommandGroup>;
            })}
            {term.length >= 2 && userId && <CommandGroup heading="Your projects">
              {projects.isLoading && <CommandItem value="loading-projects" disabled>Searching your projects…</CommandItem>}
              {(projects.data ?? []).map(project => <CommandItem key={project.id} value={`project-${project.id}`} onSelect={() => { close(); void navigate({ to: "/projects/$project", params: { project: project.id } }); }}><FolderOpen className="h-4 w-4" /><span className="min-w-0 flex-1 truncate">{project.title}</span><span className="text-xs text-muted-foreground">{project.status.replace(/_/g," ")}</span></CommandItem>)}
              {!projects.isLoading && !projects.isError && !projects.data?.length && <CommandItem value="no-projects" disabled>No matching projects</CommandItem>}
            </CommandGroup>}
            {term.length >= 2 && userId && <CommandGroup heading="Your print orders">
              {printOrders.isLoading && <CommandItem value="loading-orders" disabled>Searching your print orders…</CommandItem>}
              {(printOrders.data ?? []).map(row => <CommandItem key={row.order_id} value={`order-${row.order_number}`} disabled><FileText className="h-4 w-4" /><span className="min-w-0 flex-1"><span className="block font-medium">{row.order_number}</span><span className="block text-xs text-muted-foreground">{new Date(row.created_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"})} · {money(row.total_amount)}</span></span><span className="text-xs capitalize text-muted-foreground">{row.status.replace(/_/g," ")}</span></CommandItem>)}
              {!printOrders.isLoading && !printOrders.isError && !printOrders.data?.length && <CommandItem value="no-orders" disabled>No matching print orders</CommandItem>}
            </CommandGroup>}
            {!!helpResults.length && <CommandGroup heading="Help & quick links">
              {helpResults.map(item => <CommandItem key={item.title} value={`help-${item.title}`} onSelect={() => goHelp(item.action)}><CircleHelp className="h-4 w-4" /><span className="min-w-0"><span className="block">{item.title}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span></CommandItem>)}
            </CommandGroup>}
            <CommandGroup heading="Quick links">
              <CommandItem value="quick-print-studio" onSelect={() => goHelp("printing")}>Print Studio</CommandItem>
              <CommandItem value="quick-my-projects" onSelect={() => { close(); void navigate({ to: "/projects" }); }}>My projects and orders</CommandItem>
              <CommandItem value="quick-contact" onSelect={() => { close(); void navigate({ to: "/contact" }); }}>Contact the studio</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  </>;
}
