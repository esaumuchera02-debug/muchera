import { describe, expect, it } from "vitest";
import { isTerminalSafaricomFailure, SAFARICOM_RECONCILIATION_INTERVAL_MS, shouldReconcilePendingPayment } from "@/lib/print-payment-status";

describe("print order M-Pesa retry reconciliation", () => {
  const now = Date.parse("2026-12-22T18:00:00.000Z");
  it("checks a pending STK request after the reconciliation interval", () => {
    expect(shouldReconcilePendingPayment({
      status: "pending",
      checkout_request_id: "ws_CO_123",
      updated_at: new Date(now - SAFARICOM_RECONCILIATION_INTERVAL_MS).toISOString(),
    }, now)).toBe(true);
  });
  it("does not query fresh, completed or untracked attempts", () => {
    expect(shouldReconcilePendingPayment({
      status: "pending", checkout_request_id: "ws_CO_123",
      updated_at: new Date(now - 10_000).toISOString(),
    }, now)).toBe(false);
    expect(shouldReconcilePendingPayment({
      status: "paid", checkout_request_id: "ws_CO_123",
      updated_at: new Date(now - 120_000).toISOString(),
    }, now)).toBe(false);
    expect(shouldReconcilePendingPayment({
      status: "pending", updated_at: new Date(now - 120_000).toISOString(),
    }, now)).toBe(false);
  });
  it("releases retry locks only for a definite non-zero Safaricom result", () => {
    expect(isTerminalSafaricomFailure("1037")).toBe(true);
    expect(isTerminalSafaricomFailure(1032)).toBe(true);
    expect(isTerminalSafaricomFailure("0")).toBe(false);
    expect(isTerminalSafaricomFailure(undefined)).toBe(false);
  });
});
