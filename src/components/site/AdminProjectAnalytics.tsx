import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Banknote, BriefcaseBusiness, CheckCircle2, Clock3, Star } from "lucide-react";

type Project = { id: string; title: string; status: string; created_at: string; updated_at: string };
type Payment = { amount: number; status: string; paid_at: string | null };
type Review = { rating: number; created_at: string };
type Artwork = { status: string; created_at: string };
const db = supabase as unknown as { from: (table: string) => any };
const money = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);
const label: Record<string, string> = { submitted: "Submitted", reviewing: "Reviewing", quoted: "Quoted", in_progress: "In progress", client_review: "Client review", approved: "Approved", delivered: "Delivered" };

export function AdminProjectAnalytics() {
  const query = useQuery({
    queryKey: ["admin-project-analytics"],
    queryFn: async () => {
      const [projects, payments, reviews, artwork] = await Promise.all([
        db.from("client_projects").select("id,title,status,created_at,updated_at").order("created_at", { ascending: false }).limit(1000),
        db.from("project_payments").select("amount,status,paid_at").limit(2000),
        db.from("project_reviews").select("rating,created_at").limit(1000),
        db.from("project_artwork_reviews").select("status,created_at").limit(2000),
      ]);
      const failed = [projects, payments, reviews, artwork].find(result => result.error);
      if (failed) throw failed.error;
      return {
        projects: (projects.data ?? []) as Project[],
        payments: (payments.data ?? []) as Payment[],
        reviews: (reviews.data ?? []) as Review[],
        artwork: (artwork.data ?? []) as Artwork[],
      };
    },
    refetchInterval: 60000,
  });
  if (query.isLoading) return <div className="rounded-2xl border p-8 text-sm text-muted-foreground">Loading project analytics…</div>;
  if (query.isError || !query.data) return <div className="rounded-2xl border border-destructive/30 p-6"><p role="alert" className="text-sm text-destructive">Project analytics could not be loaded. Check that the project payment, review and artwork migrations are applied.</p><button type="button" className="mt-3 text-sm font-semibold underline" onClick={() => void query.refetch()}>Try again</button></div>;
  const { projects, payments, reviews, artwork } = query.data;
  const paid = payments.filter(item => item.status === "paid");
  const delivered = projects.filter(item => item.status === "delivered").length;
  const active = projects.filter(item => !["delivered", "cancelled"].includes(item.status)).length;
  const averageRating = reviews.length ? reviews.reduce((sum, item) => sum + Number(item.rating), 0) / reviews.length : 0;
  const totalPaid = paid.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const statuses = Object.keys(label).map(status => ({ status, count: projects.filter(project => project.status === status).length })).filter(item => item.count > 0);
  const maxStatus = Math.max(1, ...statuses.map(item => item.count));
  const now = new Date();
  const recent = projects.filter(item => new Date(item.created_at).getTime() >= now.getTime() - 30 * 86400000).length;
  const cards = [
    { title: "Total projects", value: projects.length.toLocaleString("en-KE"), note: `${recent} created in the last 30 days`, icon: BriefcaseBusiness },
    { title: "Active projects", value: active.toLocaleString("en-KE"), note: `${delivered} delivered`, icon: Clock3 },
    { title: "Payments received", value: money(totalPaid), note: `${paid.length} successful payment records`, icon: Banknote },
    { title: "Average rating", value: reviews.length ? `${averageRating.toFixed(1)} / 5` : "—", note: `${reviews.length} client reviews`, icon: Star },
  ];
  return <section className="space-y-6">
    <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">STUDIO PERFORMANCE</p><h2 className="mt-1 font-display text-3xl">Project analytics</h2><p className="mt-1 text-sm text-muted-foreground">A live operational snapshot of project delivery, payments and client feedback.</p></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{cards.map(card => <article key={card.title} className="rounded-2xl border border-line bg-card p-4 sm:p-5"><div className="flex items-center gap-2 text-xs text-muted-foreground"><card.icon className="h-4 w-4"/>{card.title}</div><p className="mt-3 break-words font-display text-2xl tabular-nums sm:text-3xl">{card.value}</p><p className="mt-1 text-xs text-muted-foreground">{card.note}</p></article>)}</div>
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-2xl border border-line bg-card p-5"><div className="flex items-center gap-2"><Activity className="h-4 w-4"/><h3 className="font-semibold">Project pipeline</h3></div><p className="mt-1 text-xs text-muted-foreground">Current projects grouped by workflow stage.</p>{statuses.length ? <div className="mt-5 space-y-4">{statuses.map(item => <div key={item.status}><div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span>{label[item.status]}</span><span className="font-semibold tabular-nums">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-foreground" style={{ width: `${item.count / maxStatus * 100}%` }}/></div></div>)}</div> : <p className="mt-5 text-sm text-muted-foreground">No projects to report yet.</p>}</section>
      <section className="rounded-2xl border border-line bg-card p-5"><div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4"/><h3 className="font-semibold">Delivery & quality</h3></div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-muted/50 p-4"><p className="font-display text-2xl">{projects.length ? Math.round(delivered / projects.length * 100) : 0}%</p><p className="mt-1 text-xs text-muted-foreground">Delivered share</p></div><div className="rounded-xl bg-muted/50 p-4"><p className="font-display text-2xl">{artwork.filter(item => item.status === "changes_requested").length}</p><p className="mt-1 text-xs text-muted-foreground">Revision requests</p></div><div className="rounded-xl bg-muted/50 p-4"><p className="font-display text-2xl">{artwork.length}</p><p className="mt-1 text-xs text-muted-foreground">Artwork versions shared</p></div><div className="rounded-xl bg-muted/50 p-4"><p className="font-display text-2xl">{artwork.filter(item => item.status === "approved").length}</p><p className="mt-1 text-xs text-muted-foreground">Artwork approvals</p></div></div></section>
    </div>
    <p className="text-xs text-muted-foreground">Figures are based on records currently available in Muchera Connect. Payment totals include records marked paid; this is an operational summary, not an accounting statement.</p>
  </section>;
}
