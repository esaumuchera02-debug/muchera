import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";
import { wrappedPeriod } from "@/lib/wrapped-year";

const EMPTY = z.object({});
const PAID = ["paid", "processing", "ready", "completed", "ready_for_collection"];

type PrintRow = {
  id: string;
  status: string;
  created_at: string;
  total_amount: number | string | null;
  items: unknown;
};

function pageCount(items: unknown): number {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, raw) => {
    if (!raw || typeof raw !== "object") return sum;
    const item = raw as Record<string, unknown>;
    const bulk = item["bulkDetails"] as
      { job?: { documents?: Array<{ pages?: number; copies?: number }> } } | undefined;
    if (bulk?.job?.documents?.length) {
      return (
        sum +
        bulk.job.documents.reduce(
          (n, doc) =>
            n + Math.max(0, Number(doc.pages) || 0) * Math.max(0, Number(doc.copies) || 0),
          0,
        )
      );
    }
    const quantity = Math.max(0, Number(item["quantity"]) || 0);
    const unit = String(item["unit"] ?? "").toLowerCase();
    return sum + (unit.includes("page") || unit.includes("copy") ? quantity : 0);
  }, 0);
}

function summarize(rows: PrintRow[]) {
  const paid = rows.filter((row) => PAID.includes(row.status));
  const months = new Map<string, number>();
  for (const row of rows) {
    const month = new Intl.DateTimeFormat("en", {
      month: "long",
      timeZone: "Africa/Nairobi",
    }).format(new Date(row.created_at));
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

export const getMucheraWrapped = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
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
      db
        .from("print_orders")
        .select("id,status,created_at,total_amount,items")
        .ilike("customer_email", email)
        .gte("created_at", start)
        .lt("created_at", end)
        .order("created_at", { ascending: false })
        .limit(1000),
      db
        .from("client_projects")
        .select("id,service_slug,status,payment_stage,created_at")
        .ilike("contact_email", email)
        .gte("created_at", start)
        .lt("created_at", end)
        .order("created_at", { ascending: false })
        .limit(1000),
      db
        .from("custom_offers")
        .select("id,status,created_at")
        .ilike("client_email", email)
        .gte("created_at", start)
        .lt("created_at", end)
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);
    if (customerRowsResult.error || projectResult.error || offerResult.error) {
      throw new Error(
        `Your ${year} Muchera activity is temporarily unavailable. Please try again.`,
      );
    }
    const printRows = (customerRowsResult.data ?? []) as PrintRow[];
    const projects = (projectResult.data ?? []) as Array<{
      id: string;
      created_at: string;
      service_slug: string;
      status: string;
      payment_stage: string;
    }>;
    const offers = (offerResult.data ?? []) as Array<{
      id: string;
      created_at: string;
      status: string;
    }>;
    const offerIds = offers.map((row) => row.id);
    const offerPaymentsResult = offerIds.length
      ? await db.from("custom_offer_payments").select("amount,status").in("offer_id", offerIds)
      : { data: [], error: null };
    if (offerPaymentsResult.error) {
      throw new Error(
        "Your verified custom-offer payment history is temporarily unavailable. Please try again.",
      );
    }
    const printSummary = summarize(printRows);
    const offerPaymentRows = (offerPaymentsResult.data ?? []) as Array<{
      status: string;
      amount: number | string | null;
    }>;
    const offerPaidKes = offerPaymentRows
      .filter((row) => row.status === "paid")
      .reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
    const personalActivity = [
      ...printRows.map((row) => ({ created_at: row.created_at })),
      ...projects.map((row) => ({ created_at: row.created_at })),
      ...offers.map((row) => ({ created_at: row.created_at })),
    ];
    const monthCounts = new Map<string, number>();
    for (const row of personalActivity) {
      const month = new Intl.DateTimeFormat("en", {
        month: "long",
        timeZone: "Africa/Nairobi",
      }).format(new Date(row.created_at));
      monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
    }
    const personal = {
      ...printSummary,
      projects: projects.length,
      fundedProjects: projects.filter((row) =>
        ["funded", "final_due", "settled"].includes(row.payment_stage),
      ).length,
      offers: offers.length,
      activities: personalActivity.length,
      spentKes: printSummary.spentKes + offerPaidKes,
      favouriteMonth: [...monthCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    };
    const { data: adminResult, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    const isAdmin = !roleError && adminResult === true;
    if (!isAdmin) return { year, brand: "Muchera Origin", personal, isAdmin: false };

    const [allPrintResult, allProjectsResult, allOffersResult, quickSalesResult] =
      await Promise.all([
        db
          .from("print_orders")
          .select("id,status,created_at,total_amount,items")
          .gte("created_at", start)
          .lt("created_at", end)
          .order("created_at", { ascending: false })
          .limit(10000),
        db
          .from("client_projects")
          .select("id,created_at,payment_stage")
          .gte("created_at", start)
          .lt("created_at", end)
          .order("created_at", { ascending: false })
          .limit(5000),
        db
          .from("custom_offers")
          .select("id,created_at")
          .gte("created_at", start)
          .lt("created_at", end)
          .order("created_at", { ascending: false })
          .limit(5000),
        db
          .from("custom_offer_sales")
          .select("id,status,amount_kes,created_at")
          .gte("created_at", start)
          .lt("created_at", end)
          .order("created_at", { ascending: false })
          .limit(5000),
      ]);
    if (
      allPrintResult.error ||
      allProjectsResult.error ||
      allOffersResult.error ||
      quickSalesResult.error
    ) {
      throw new Error("The private Muchera business recap could not be loaded.");
    }
    const rows = (allPrintResult.data ?? []) as PrintRow[];
    const allProjects = (allProjectsResult.data ?? []) as Array<{
      id: string;
      created_at: string;
      payment_stage: string;
    }>;
    const allOffers = (allOffersResult.data ?? []) as Array<{ id: string; created_at: string }>;
    const paidQuickSales = (
      (quickSalesResult.data ?? []) as Array<{
        id: string;
        status: string;
        amount_kes: number | string | null;
        created_at: string;
      }>
    ).filter((row) => row.status === "paid");
    const allOfferPayments = allOffers.length
      ? await db
          .from("custom_offer_payments")
          .select("amount,status")
          .in(
            "offer_id",
            allOffers.map((row) => row.id),
          )
      : { data: [], error: null };
    if (allOfferPayments.error) {
      throw new Error("The private Muchera custom-offer payment summary could not be loaded.");
    }
    const paid = rows.filter((row) => PAID.includes(row.status));
    const activities = [
      ...rows.map((row) => ({ created_at: row.created_at })),
      ...allProjects.map((row) => ({ created_at: row.created_at })),
      ...allOffers.map((row) => ({ created_at: row.created_at })),
      ...paidQuickSales.map((row) => ({ created_at: row.created_at })),
    ];
    const monthly = new Map<string, number>();
    for (const row of activities) {
      const month = new Intl.DateTimeFormat("en", {
        month: "short",
        timeZone: "Africa/Nairobi",
      }).format(new Date(row.created_at));
      monthly.set(month, (monthly.get(month) ?? 0) + 1);
    }
    const allOfferPaymentRows = (allOfferPayments.data ?? []) as Array<{
      status: string;
      amount: number | string | null;
    }>;
    const collectedKes =
      paid.reduce((sum, row) => sum + Number(row.total_amount ?? 0), 0) +
      allOfferPaymentRows
        .filter((row) => row.status === "paid")
        .reduce((sum, row) => sum + Number(row.amount ?? 0), 0) +
      paidQuickSales.reduce((sum, row) => sum + Number(row.amount_kes ?? 0), 0);
    return {
      year,
      brand: "Muchera Origin",
      personal,
      isAdmin: true,
      business: {
        activities: activities.length,
        orders: rows.length,
        projects: allProjects.length,
        offers: allOffers.length,
        quickSales: paidQuickSales.length,
        fundedProjects: allProjects.filter((row) =>
          ["funded", "final_due", "settled"].includes(row.payment_stage),
        ).length,
        paidOrders: paid.length,
        pages: rows.reduce((sum, row) => sum + pageCount(row.items), 0),
        collectedKes,
        collectionNote:
          "Collections include recorded print orders, paid custom offers and paid quick sales. Creative project records track payment stage, not payment amounts.",
        monthly: [...monthly.entries()],
        busiestMonth: [...monthly.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
        dataNote:
          rows.length >= 10000 || allProjects.length >= 5000 || allOffers.length >= 5000
            ? "One or more business activity totals are capped at the latest records."
            : null,
      },
    };
  });
