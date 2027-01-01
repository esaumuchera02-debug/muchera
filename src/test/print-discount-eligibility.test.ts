import { describe, expect, it, vi } from "vitest";
import { assertPrintDiscountAvailable } from "@/lib/print-discount-eligibility.server";

function database(results: Array<{ data: unknown; error?: unknown }>) {
  const update = vi.fn(() => { throw new Error("Eligibility must not write"); });
  const remove = vi.fn(() => { throw new Error("Eligibility must not delete"); });
  const chain: any = { update, delete: remove };
  for (const method of ["select", "ilike", "in", "limit", "eq"]) chain[method] = () => chain;
  chain.maybeSingle = vi.fn(async () => results.shift());
  return { from: () => chain, update, remove };
}

describe("read-only welcome discount eligibility", () => {
  it("rejects a paid reservation without stamping the customer's record", async () => {
    const db = database([{ data: null }, { data: { order_id: "order", redeemed_at: null, reserved_until: "2000-01-01" } }, { data: { status: "paid" } }]);
    await expect(assertPrintDiscountAvailable(db, "customer@example.com")).rejects.toThrow();
    expect(db.update).not.toHaveBeenCalled();
    expect(db.remove).not.toHaveBeenCalled();
  });
  it("allows an expired unpaid reservation without deleting it", async () => {
    const db = database([{ data: null }, { data: { order_id: "order", redeemed_at: null, reserved_until: "2000-01-01" } }, { data: { status: "awaiting_payment" } }]);
    await expect(assertPrintDiscountAvailable(db, "customer@example.com")).resolves.toBeUndefined();
    expect(db.remove).not.toHaveBeenCalled();
  });
  it("fails closed when the reserved order cannot be checked", async () => {
    const db = database([{ data: null }, { data: { order_id: "order", redeemed_at: null, reserved_until: "2000-01-01" } }, { data: null, error: { code: "unavailable" } }]);
    await expect(assertPrintDiscountAvailable(db, "customer@example.com")).rejects.toThrow();
  });
});