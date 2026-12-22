import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";

const EMPTY = z.object({});
const YEAR_START = "2026-01-01T00:00:00.000Z";
const YEAR_END = "2027-01-01T00:00:00.000Z";
const PAID = ["paid", "processing", "ready", "completed", "ready_for_collection"];

type PrintRow = { id: string; status: string; created_at: string; total_amount: number | string | null; items: unknown };

function pageCount(items: unknown): number {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, raw) => {
    if (!raw || typeof raw !== "object") return sum;
    const item = raw as Record<string, unknown>;
    const bulk = item.bulkDetails as { job?: { documents?: Array<{ pages?: number; copies?: number }> } } | undefined;
    if (bulk?.job?.documents?.length) {
      return sum + bulk.job.documents.reduce((n, doc) => n + Math.max(0, Number(doc.pages) || 0) * Math.max(0, Number(doc.copies) || 0), 0);
    }
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const unit = String(item.unit ?? "").toLowerCase();
    return sum + (unit.includes("page") || unit.includes("copy") ? quantity : 0);
  }, 0);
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
    firstOrderAt: rows.length ? rows[rows.length - 1].created_at : null,
    latestOrderAt: rows[0]?.created_at ?? null,
    isLimited: rows.length >= 1000,
  };
}

export const getMucheraWrapped2026 = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    const user = auth?.user;
    if (authError || !isVerifiedSupabaseUser(user)) {
      throw new Error("Sign in with a verified email to open your Muchera Wrapped.");
    }
    const email = user.email!.trim().toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: customerRows, error: customerError } = await supabaseAdmin
      .from("print_orders")
      .select("id,status,created_at,total_amount,items")
      .ilike("customer_email", email)
      .gte("created_at", YEAR_START).lt("created_at", YEAR_END)
      .order("created_at", { ascending: false }).limit(1000);
    if (customerError) throw new Error("Your 2026 print history is temporarily unavailable. Please try again.");
    const personal = summarize((customerRows ?? []) as PrintRow[]);
    const { data: adminResult, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    const isAdmin = !roleError && adminResult === true;
    if (!isAdmin) return { year: 2026, brand: "Muchera Origin", personal, isAdmin: false };

    const { data: allRows, error: businessError } = await supabaseAdmin
      .from("print_orders")
      .select("id,status,created_at,total_amount,items")
      .gte("created_at", YEAR_START).lt("created_at", YEAR_END)
      .order("created_at", { ascending: false }).limit(10000);
    if (businessError) throw new Error("The private business recap could not be loaded.");
    const rows = (allRows ?? []) as PrintRow[];
    const paid = rows.filter(row => PAID.includes(row.status));
    const monthly = new Map<string, number>();
    for (const row of rows) {
      const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(new Date(row.created_at));
      monthly.set(month, (monthly.get(month) ?? 0) + 1);
    }
    return {
      year: 2026, brand: "Muchera Origin", personal, isAdmin: true,
      business: {
        orders: rows.length,
        paidOrders: paid.length,
        pages: rows.reduce((sum, row) => sum + pageCount(row.items), 0),
        collectedKes: paid.reduce((sum, row) => sum + Number(row.total_amount ?? 0), 0),
        monthly: [...monthly.entries()],
        busiestMonth: [...monthly.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
        dataNote: rows.length >= 10000 ? "Business totals are capped at the latest 10,000 records." : null,
      },
    };
  });
