import { PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, ChevronDown, Copy, Download, FileImage, FileText, Mail, MessageCircle, Phone, Search, Printer, Palette, Video, Globe, Layers, BriefcaseBusiness } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { convertServiceEnquiry } from "@/lib/enquiries.functions";

type Enquiry = {
  id: string; department: string; created_at: string; service_name: string; customer_name: string;
  email: string; phone: string; status: string; details: unknown; attachments: unknown; converted_project_id?: string | null;
};
type Attachment = { path: string; name: string };
const statusOptions = [
  { value: "new", label: "New", tone: "new" },
  { value: "in progress", label: "In progress", tone: "progress" },
  { value: "done", label: "Done", tone: "done" },
] as const;
function CountUp({ value }: { value: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCount(value); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 450);
      setCount(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <>{count}</>;
}

function relativeTime(value: string) {
  const date = new Date(value);
  const delta = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days} day${days === 1 ? "" : "s"} ago` : date.toLocaleDateString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function humanize(key: string) {
  const aliases: Record<string, string> = { product: "Product", size: "Size", quantity: "Quantity", finishing: "Finishing", fulfilment: "Fulfilment", fulfillment: "Fulfilment", delivery_address: "Delivery address", deliveryAddress: "Delivery address" };
  return aliases[key] ?? key.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ").replace(/^./, s => s.toUpperCase());
}
function displayValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(displayValue).join(", ");
  const raw = String(value);
  if (raw.toLowerCase() === "y" || raw.toLowerCase() === "yes") return "Yes";
  if (raw.toLowerCase() === "n" || raw.toLowerCase() === "no") return "No";
  return raw;
}
function imageFile(file: Attachment) { return /\.(png|jpe?g|gif|webp|avif|heic)$/i.test(file.name); }

function EnquiryAttachment({ file, onPreview }: { file: Attachment; onPreview: (url: string, name: string) => void }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!imageFile(file)) return;
    let active = true;
    void supabase.storage.from("enquiry-files").createSignedUrl(file.path, PRIVATE_LINK_TTL_SECONDS).then(({ data }) => {
      if (active && data?.signedUrl) setUrl(data.signedUrl);
    });
    return () => { active = false; };
  }, [file.path]);
  async function preview() {
    if (!imageFile(file)) return;
    setLoading(true);
    const { data, error } = await supabase.storage.from("enquiry-files").createSignedUrl(file.path, PRIVATE_LINK_TTL_SECONDS);
    setLoading(false);
    if (error || !data?.signedUrl) { toast.error("This attachment preview is unavailable."); return; }
    setUrl(data.signedUrl);
    onPreview(data.signedUrl, file.name);
  }
  async function download() {
    const { data, error } = await supabase.storage.from("enquiry-files").download(file.path);
    if (error || !data) { toast.error("This attachment could not be downloaded."); return; }
    const href = URL.createObjectURL(data);
    const anchor = document.createElement("a");
    anchor.href = href; anchor.download = file.name; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  return <div className="admin-attachment">
    <button type="button" onClick={preview} disabled={!imageFile(file) || loading} aria-label={imageFile(file) ? `Preview ${file.name}` : file.name} className="admin-attachment-preview">
      {imageFile(file) && url ? <img src={url} alt={file.name} /> : imageFile(file) ? <FileImage className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
    </button>
    <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{imageFile(file) ? "Image attachment" : "Document attachment"}</p><p className="truncate text-[11px] text-muted-foreground">{imageFile(file) ? "Preview attached image" : "Download attached document"}</p></div>
    <button type="button" className="admin-attachment-download" onClick={download} aria-label={`Download ${file.name}`}><Download className="h-4 w-4" /></button>
  </div>;
}

export function AdminEnquiries({ enquiries, loading, error, filter, onFilter, highlightedIds = [], focusedEnquiryId, onEnquiryFocusHandled, onStatusChanged }: {
  enquiries: Enquiry[]; loading: boolean; error: boolean; filter: string; onFilter: (value: string) => void; highlightedIds?: string[]; focusedEnquiryId?: string | null; onEnquiryFocusHandled?: () => void; onStatusChanged?: (event: { id: string; title: string; customer: string; status: string; date: string }) => void;
}) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const client = useQueryClient();
  const convert = useServerFn(convertServiceEnquiry);
  const convertMutation = useMutation<{ projectId: string; alreadyConverted: boolean; notificationEmail: "sent" | "suppressed" | "failed" | "not_needed" }, Error, string>({
    mutationFn: (enquiryId: string) => convert({ data: { enquiryId } }),
    onSuccess: result => {
      void client.invalidateQueries({ queryKey: ["enquiries"] });
      void client.invalidateQueries({ queryKey: ["projects", "studio-dashboard"] });
      toast.success(result.alreadyConverted ? "This enquiry is already linked to a project." : result.notificationEmail === "sent" ? "Project created and client notified by email." : "Project created. Client email notification could not be confirmed.");
    },
    onError: error => toast.error(error instanceof Error ? error.message : "The enquiry could not be converted."),
  });
  useEffect(() => {
    if (!focusedEnquiryId || !enquiries.some(row => row.id === focusedEnquiryId)) return;
    setExpanded(focusedEnquiryId);
    onEnquiryFocusHandled?.();
  }, [focusedEnquiryId, enquiries, onEnquiryFocusHandled]);
  const mutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string; previousStatus?: string; title?: string; customer?: string }) => {
      const { error: updateError } = await supabase.from("service_enquiries").update({ status }).eq("id", id);
      if (updateError) throw updateError;
    },
    onMutate: async ({ id, status }) => {
      await client.cancelQueries({ queryKey: ["enquiries"] });
      const previous = client.getQueryData<Enquiry[]>(["enquiries"]);
      client.setQueryData<Enquiry[]>(["enquiries"], old => old?.map(row => row.id === id ? { ...row, status } : row));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) client.setQueryData(["enquiries"], context.previous);
      toast.error("Status could not be updated. Your previous status has been restored.");
    },
    onSuccess: (_data, variables) => {
      onStatusChanged?.({ id: variables.id, title: variables.title ?? "Service enquiry", customer: variables.customer ?? "Client", status: variables.status, date: new Date().toISOString() });
      toast.success(`Enquiry marked ${variables.status}.`, { action: { label: "Undo", onClick: () => {
        const previous = variables.previousStatus ?? "new";
        mutation.mutate({ id: variables.id, status: previous });
      } } });
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["enquiries"] }),
  });
  const rows = useMemo(() => enquiries.filter(row => {
    const matchesFilter = filter === "all" || row.status === filter;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [row.service_name, row.customer_name, row.email, row.phone, row.department].some(value => String(value ?? "").toLowerCase().includes(term));
    return matchesFilter && matchesSearch;
  }), [enquiries, filter, search]);
  const counts = (status: string) => enquiries.filter(row => status === "all" || row.status === status).length;
  const copy = async (value: string, label: string) => {
    try { await navigator.clipboard.writeText(value); toast.success(`${label} copied.`); }
    catch { toast.error(`Could not copy ${label.toLowerCase()}.`); }
  };
  const download = (url: string) => { const anchor = document.createElement("a"); anchor.href = url; anchor.download = lightbox?.name ?? "attachment"; anchor.target = "_blank"; anchor.click(); };

  return <section aria-labelledby="enquiries-heading" className="admin-enquiries">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">INCOMING WORK</p><h2 id="enquiries-heading" className="mt-2 font-display text-2xl sm:text-3xl">Service enquiries</h2><p className="mt-1 text-sm text-muted-foreground">Review requests and keep each customer updated.</p></div><label className="admin-enquiry-search flex h-11 items-center gap-2 rounded-xl border px-3"><Search className="h-4 w-4 text-muted-foreground" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search enquiries…" aria-label="Search enquiries" className="min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></label></div>
    <nav aria-label="Filter enquiries" className="mt-5 flex gap-2 overflow-x-auto pb-2">{["all", "new", "in progress", "done"].map(status => <Button key={status} size="pill" variant={filter === status ? "brand" : "outline"} onClick={() => onFilter(status)} className="shrink-0 capitalize">{status === "all" ? "All" : status} <span className="ml-1 opacity-70"><CountUp value={counts(status)} /></span></Button>)}</nav>
    {loading && <div className="admin-loading grid gap-3 rounded-2xl border p-5"><div className="h-4 w-1/3 animate-pulse rounded bg-muted" /><div className="h-3 w-2/3 animate-pulse rounded bg-muted" /><div className="h-3 w-1/2 animate-pulse rounded bg-muted" /></div>}
    {error && <p role="alert" className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">Enquiries could not be loaded. Refresh the page to try again.</p>}
    {!loading && !error && rows.length === 0 && <div className="admin-empty rounded-2xl border border-dashed px-5 py-12 text-center"><Check className="mx-auto h-7 w-7 text-[var(--admin-accent)]" /><p className="mt-3 font-medium">{search ? "No matching enquiries" : filter === "all" ? "Your inbox is clear" : `No ${filter} enquiries`}</p><p className="mt-1 text-sm text-muted-foreground">{search ? "Try a different name, email or service." : "New customer requests will appear here as they arrive."}</p></div>}
    <div className="mt-3 grid gap-3"><AnimatePresence initial={false} mode="popLayout">{rows.map((row, index) => {
      const details = Object.entries((row.details ?? {}) as Record<string, unknown>).filter(([, value]) => value !== "" && value != null);
      const files = (row.attachments as Attachment[] | null) ?? [];
      const current = statusOptions.find(option => option.value === row.status) ?? statusOptions[0];
      const expandedNow = expanded === row.id;
      const ServiceIcon = row.department.toLowerCase().includes("print") ? Printer : row.department.toLowerCase().includes("design") ? Palette : row.department.toLowerCase().includes("motion") || row.department.toLowerCase().includes("video") ? Video : row.department.toLowerCase().includes("web") ? Globe : Layers;
      const phoneDigits = row.phone.replace(/\D/g, "").replace(/^0/, "254");
      return <motion.article key={row.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, scale: 0.985 }} transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }} style={{ animationDelay: `${index * 40}ms` }} className={`admin-enquiry-card admin-enter rounded-2xl border bg-card ${expandedNow ? "is-expanded" : ""} ${highlightedIds.includes(row.id) ? "is-new" : ""}`}>
        <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <span className="admin-enquiry-icon grid h-10 w-10 shrink-0 place-items-center rounded-xl"><ServiceIcon className="h-4 w-4" /></span>
          <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={expandedNow} onClick={() => setExpanded(expandedNow ? null : row.id)}>
            <span className="block truncate text-xs text-muted-foreground">{row.department} · {row.customer_name}</span>
            <span className="mt-1 block truncate font-display text-lg">{row.service_name}</span>
          </button>
          <time className="shrink-0 text-[11px] text-muted-foreground" dateTime={row.created_at} title={new Date(row.created_at).toLocaleDateString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric" })}>{relativeTime(row.created_at)}</time>
          <DropdownMenu><DropdownMenuTrigger asChild><button type="button" className={`admin-status-pill status-enquiry-${current.tone}`} aria-label={`Change status, currently ${current.label}`}><i />{current.label}<ChevronDown className="ml-1 h-3.5 w-3.5" /></button></DropdownMenuTrigger><DropdownMenuContent align="end">{statusOptions.map(option => <DropdownMenuItem key={option.value} onSelect={() => mutation.mutate({ id: row.id, status: option.value, previousStatus: row.status, title: row.service_name, customer: row.customer_name })}><span className={`admin-status-dot status-dot-${option.tone}`} />{option.label}{row.status === option.value && <Check className="ml-auto h-4 w-4" />}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
          <button type="button" onClick={() => setExpanded(expandedNow ? null : row.id)} aria-label={expandedNow ? "Collapse enquiry" : "Expand enquiry"} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border"><ChevronDown className={`h-4 w-4 transition-transform ${expandedNow ? "rotate-180" : ""}`} /></button>
        </div>
        {expandedNow && <div className="admin-enquiry-expanded border-t px-4 pb-5 pt-4 sm:px-5">
          <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{details.map(([key, value]) => <div key={key}><dt className="text-[11px] font-semibold uppercase tracking-[.1em] text-muted-foreground">{humanize(key)}</dt><dd className="mt-1 break-words text-sm font-medium">{displayValue(value)}</dd></div>)}</dl>
          {files.length > 0 && <div className="mt-5"><p className="mb-2 text-xs font-semibold uppercase tracking-[.12em] text-muted-foreground">Attachments</p><div className="grid gap-2 sm:grid-cols-2">{files.map(file => <EnquiryAttachment key={file.path} file={file} onPreview={(url, name) => setLightbox({ url, name })} />)}</div></div>}
          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
            <Button asChild variant="outline" size="pill"><a href={`tel:${row.phone}`}><Phone className="h-4 w-4" />Call</a></Button>
            <Button asChild variant="outline" size="pill"><a href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hi ${row.customer_name}, I'm following up on your ${row.service_name} enquiry.`)}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a></Button>
            <Button asChild variant="outline" size="pill"><a href={`mailto:${row.email}`}><Mail className="h-4 w-4" />Email</a></Button>
            <Button type="button" variant="ghost" size="pill" onClick={() => copy(row.phone, "Phone number")}><Copy className="h-4 w-4" />Copy phone</Button>
            <Button type="button" variant="ghost" size="pill" onClick={() => copy(row.email, "Email address")}><Copy className="h-4 w-4" />Copy email</Button>
            {row.converted_project_id ? <Button asChild variant="brand" size="pill"><a href={`/projects/${row.converted_project_id}`}>Open project</a></Button> : <Button type="button" variant="brand" size="pill" disabled={convertMutation.isPending} onClick={() => convertMutation.mutate(row.id)}><BriefcaseBusiness className="h-4 w-4" />{convertMutation.isPending ? "Creating…" : "Create project"}</Button>}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Received {new Date(row.created_at).toLocaleDateString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric" })}</p>
        </div>}
      </motion.article>;
    })}</AnimatePresence></div>
    <Dialog open={!!lightbox} onOpenChange={open => !open && setLightbox(null)}><DialogContent className="admin-lightbox max-w-4xl border-0 bg-transparent p-2 shadow-none"><DialogTitle className="sr-only">Image attachment preview</DialogTitle><DialogDescription className="sr-only">Full-size attachment preview.</DialogDescription>{lightbox && <><img src={lightbox.url} alt="Attached image preview" className="max-h-[78vh] w-full rounded-xl object-contain" /><div className="flex items-center justify-between gap-3 rounded-xl bg-background p-3"><span className="truncate text-sm">Image attachment</span><Button size="pill" variant="outline" onClick={() => download(lightbox.url)}><Download className="h-4 w-4" />Download</Button></div></>}</DialogContent></Dialog>
  </section>;
}
