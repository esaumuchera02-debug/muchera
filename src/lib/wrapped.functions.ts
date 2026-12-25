import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";
import { optionalTable } from "@/lib/optional-table";
import { wrappedPeriod, wrappedSeason, nairobiYear } from "@/lib/wrapped-year";

const EMPTY = z.object({});
const PAID = ["paid", "processing", "ready", "completed", "ready_for_collection"];

type PrintRow = { id: string; status: string; created_at: string; customer_name?: string; total_amount: number | string | null; items: unknown };

function exactEmailPattern(email: string) { return email.replace(/[\\%_]/g, "\\function pageCount(items: unknown): number {"); }

function pageCount(items: unknown): number {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, raw) => {
    if (!raw || typeof raw !== "object") return sum;
    const item = raw as Record<string, unknown>;
    const bulk = item["bulkDetails"] as { job?: { documents?: Array<{ pages?: number; copies?: number }> } } | undefined;
    if (bulk?.job?.documents?.length) {
      return sum + bulk.job.documents.reduce((n, doc) => n + Math.max(0, Number(doc.pages) || 0) * Math.max(0, Number(doc.copies) || 0), 0);
    }
    const quantity = Math.max(0, Number(item["quantity"]) || 0);
    const unit = String(item["unit"] ?? "").toLowerCase();
    return sum + (unit.includes("page") || unit.includes("copy") ? quantity : 0);
  }, 0);
}

function pieceCount(items: unknown): number {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, raw) => {
    if (!raw || typeof raw !== "object") return sum;
    const item = raw as Record<string, unknown>;
    const documents = (item["bulkDetails"] as { job?: { documents?: Array<{ pages?: number; copies?: number }> } } | undefined)?.job?.documents;
    if (documents?.length) {
      return sum + documents.reduce((total, doc) => total + Math.max(0, Number(doc.pages) || 0) * Math.max(0, Number(doc.copies) || 0), 0);
    }
    return sum + Math.max(0, Number(item["quantity"]) || 0);
  }, 0);
}

function topProduct(rows: PrintRow[]): string {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!Array.isArray(row.items)) continue;
    for (const raw of row.items) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const name = typeof item["name"] === "string" ? item["name"].trim() : "";
      if (!name) continue;
      const quantity = pieceCount([item]);
      counts.set(name, (counts.get(name) ?? 0) + Math.max(1, quantity));
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Your next big idea";
}

function summarize(rows: PrintRow[]) {
  const paid = rows.filter(row => PAID.includes(row.status));
  const months = new Map<string, number>();
  for (const row of rows) {
    const month = new Intl.DateTimeFormat("en", { month: "long", timeZone: "Africa/Nairobi" }).format(new Date(row.created_at));
    months.set(month, (months.get(month) ?? 0) + 1);
  }
  const favouriteMonth = [...months.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    orders: rows.length,
    pages: rows.reduce((sum, row) => sum + pageCount(row.items), 0),
    spentKes: paid.reduce((sum, row) => sum + Number(row.total_amount ?? 0), 0),
    favouriteMonth,
    firstOrderAt: rows.at(-1)?.created_at ?? null,
    latestOrderAt: rows[0]?.created_at ?? null,
    isLimited: rows.length >= 1000,
  };
}


function activityInsights(rows: Array<{ created_at: string }>) {
  const monthLabels = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(new Date(Date.UTC(2026, i, 1))));
  const monthly = new Map(monthLabels.map(month => [month, 0]));
  const weekdays = new Map<string, number>();
  const hours = new Map<number, number>();
  const activeDays = new Set<string>();
  for (const row of rows) {
    const date = new Date(row.created_at);
    const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(date);
    monthly.set(month, (monthly.get(month) ?? 0) + 1);
    const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "Africa/Nairobi" }).format(date);
    weekdays.set(weekday, (weekdays.get(weekday) ?? 0) + 1);
    const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Nairobi" }).formatToParts(date);
    const hour = Number(parts.find(part => part.type === "hour")?.value ?? 0);
    hours.set(hour, (hours.get(hour) ?? 0) + 1);
    activeDays.add(new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(date));
  }
  const busiestHour = [...hours.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const orderingVibe = busiestHour === null ? "Still to discover" : busiestHour >= 5 && busiestHour < 11 ? "Early Bird" : busiestHour >= 11 && busiestHour < 17 ? "Midday Hustler" : "Night-Owl Creator";
  return {
    monthly: [...monthly.entries()],
    busiestDay: [...weekdays.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    orderingVibe,
    firstActivityAt: rows.length ? [...rows].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))[0]!.created_at : null,
    latestActivityAt: rows.length ? [...rows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0]!.created_at : null,
    activeDays: activeDays.size,
  };
}

function topThreeProducts(rows: PrintRow[], projects: Array<{ service_slug: string }>) {
  const counts = new Map<string, number>();
  for (const project of projects) {
    const service = String(project.service_slug ?? "").replace(/[-_]+/g, " ").trim();
    if (service) counts.set(service, (counts.get(service) ?? 0) + 1);
  }
  for (const row of rows) {
    if (!Array.isArray(row.items)) continue;
    for (const raw of row.items) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const name = typeof item["name"] === "string" ? item["name"].trim() : "";
      if (name) counts.set(name, (counts.get(name) ?? 0) + Math.max(1, pieceCount([item])));
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count }));
}

export const getMucheraWrapped = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    if (wrappedSeason() === null) return { available: false as const, year: nairobiYear() };
    const { year, start, end } = wrappedPeriod();
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    const user = auth?.user;
    if (authError || !user || !isVerifiedSupabaseUser(user)) {
      throw new Error("Sign in with a verified email to open your Muchera Wrapped.");
    }
    const email = user.email!.trim().toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const [customerRowsResult, projectResult, offerResult] = await Promise.all([
      db.from("print_orders").select("id,status,created_at,customer_name,total_amount,items")
        .ilike("customer_email", exactEmailPattern(email)).gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(1000),
      db.from("client_projects").select("id,service_slug,status,payment_stage,created_at")
        .ilike("contact_email", exactEmailPattern(email)).gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(1000),
      db.from("custom_offers").select("id,status,created_at")
        .ilike("client_email", exactEmailPattern(email)).gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(1000).then(optionalTable),
    ]);
    if (customerRowsResult.error || projectResult.error || offerResult.error) {
      throw new Error(`Your ${year} Muchera activity is temporarily unavailable. Please try again.`);
    }
    const printRows = (customerRowsResult.data ?? []) as PrintRow[];
    const projects = (projectResult.data ?? []) as Array<{ id: string; created_at: string; service_slug: string; status: string; payment_stage: string }>;
    const offers = (offerResult.data ?? []) as Array<{ id: string; created_at: string; status: string }>;
    const offerIds = offers.map(row => row.id);
    const offerPaymentsResult = offerIds.length
      ? await db.from("custom_offer_payments").select("amount,status").in("offer_id", offerIds)
      : { data: [], error: null };
    if (offerPaymentsResult.error) {
      throw new Error("Your verified custom-offer payment history is temporarily unavailable. Please try again.");
    }
    const printSummary = summarize(printRows);
    const offerPaymentRows = (offerPaymentsResult.data ?? []) as Array<{ status: string; amount: number | string | null }>;
    const offerPaidKes = offerPaymentRows.filter(row => row.status === "paid")
      .reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
    const personalActivity = [
      ...printRows.map(row => ({ created_at: row.created_at })),
      ...projects.map(row => ({ created_at: row.created_at })),
      ...offers.map(row => ({ created_at: row.created_at })),
    ];
    const insights = activityInsights(personalActivity);
    const pieces = printRows.reduce((sum, row) => sum + pieceCount(row.items), 0);
    const activities = personalActivity.length;
    const product = topProduct(printRows).toLowerCase();
    const persona = /event|flyer|banner|invitation|poster|programme/.test(product)
      ? "The Event Plug"
      : /brand|logo|business card|letterhead|identity|launch/.test(product)
        ? "The Launch Architect"
        : printSummary.pages >= 500
          ? "The Ink Collector"
          : activities >= 10 || pieces >= 1000
            ? "The Brand Builder"
            : activities >= 5
              ? "The Creative Regular"
              : activities > 0
                ? "The Idea Starter"
                : "The Next Big Thing";
    const personaLine = persona === "The Event Plug"
      ? "If there's an occasion, you're already sorting the print."
      : persona === "The Launch Architect"
        ? "You don't just have an idea. You give it a proper entrance."
        : persona === "The Ink Collector"
          ? "Your printer knows your name. At this point, you two are colleagues."
          : persona === "The Brand Builder"
            ? "You turn ideas into real things, again and again."
            : persona === "The Creative Regular"
              ? "You keep the ideas moving and the details coming together."
              : persona === "The Idea Starter"
                ? "Every great creative journey starts with one good idea."
                : "Your next idea could be the one that changes everything.";
    const personal = {
      ...printSummary,
      name: printRows[0]?.customer_name ?? "Creator",
      pieces,
      topProduct: topProduct(printRows),
      persona,
      personaLine,
      projects: projects.length,
      fundedProjects: projects.filter(row => ["funded", "final_due", "settled"].includes(row.payment_stage)).length,
      offers: offers.length,
      activities,
      spentKes: printSummary.spentKes + offerPaidKes,
      favouriteMonth: insights.monthly.slice().sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      topThree: topThreeProducts(printRows, projects),
      ...insights,
    };
    const { data: adminResult, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    const isAdmin = !roleError && adminResult === true;
    if (!isAdmin) return { year, brand: "Muchera Origin", personal, isAdmin: false };

    const [allPrintResult, allProjectsResult, allOffersResult, quickSalesResult] = await Promise.all([
      db.from("print_orders").select("id,status,created_at,total_amount,items")
        .gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(10000),
      db.from("client_projects").select("id,created_at,payment_stage")
        .gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(5000),
      db.from("custom_offers").select("id,created_at")
        .gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(5000).then(optionalTable),
      db.from("custom_offer_sales").select("id,status,amount_kes,created_at")
        .gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(5000),
    ]);
    if (allPrintResult.error || allProjectsResult.error || allOffersResult.error || quickSalesResult.error) {
      throw new Error("The private Muchera business recap could not be loaded.");
    }
    const rows = (allPrintResult.data ?? []) as PrintRow[];
    const allProjects = (allProjectsResult.data ?? []) as Array<{ id: string; created_at: string; payment_stage: string }>;
    const allOffers = (allOffersResult.data ?? []) as Array<{ id: string; created_at: string }>;
    const paidQuickSales = ((quickSalesResult.data ?? []) as Array<{ id: string; status: string; amount_kes: number | string | null; created_at: string }>).filter(row => row.status === "paid");
    const allOfferPayments = allOffers.length
      ? await db.from("custom_offer_payments").select("amount,status").in("offer_id", allOffers.map(row => row.id))
      : { data: [], error: null };
    if (allOfferPayments.error) {
      throw new Error("The private Muchera custom-offer payment summary could not be loaded.");
    }
    const paid = rows.filter(row => PAID.includes(row.status));
    const businessActivities = [
      ...rows.map(row => ({ created_at: row.created_at })),
      ...allProjects.map(row => ({ created_at: row.created_at })),
      ...allOffers.map(row => ({ created_at: row.created_at })),
      ...paidQuickSales.map(row => ({ created_at: row.created_at })),
    ];
    const monthly = new Map<string, number>();
    for (const row of businessActivities) {
      const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(new Date(row.created_at));
      monthly.set(month, (monthly.get(month) ?? 0) + 1);
    }
    const allOfferPaymentRows = (allOfferPayments.data ?? []) as Array<{ status: string; amount: number | string | null }>;
    const collectedKes = paid.reduce((sum, row) => sum + Number(row.total_amount ?? 0), 0)
      + allOfferPaymentRows.filter(row => row.status === "paid").reduce((sum, row) => sum + Number(row.amount ?? 0), 0)
      + paidQuickSales.reduce((sum, row) => sum + Number(row.amount_kes ?? 0), 0);
    return {
      year, brand: "Muchera Origin", personal, isAdmin: true,
      business: {
        activities: businessActivities.length,
        orders: rows.length,
        projects: allProjects.length,
        offers: allOffers.length,
        quickSales: paidQuickSales.length,
        fundedProjects: allProjects.filter(row => ["funded", "final_due", "settled"].includes(row.payment_stage)).length,
        paidOrders: paid.length,
        pages: rows.reduce((sum, row) => sum + pageCount(row.items), 0),
        collectedKes,
        collectionNote: "Collections include recorded print orders, paid custom offers and paid quick sales. Creative project records track payment stage, not payment amounts.",
        monthly: [...monthly.entries()],
        busiestMonth: [...monthly.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
        dataNote: rows.length >= 10000 || allProjects.length >= 5000 || allOffers.length >= 5000
          ? "One or more business activity totals are capped at the latest records." : null,
      },
    };
  });
