import { describe, expect, it } from "vitest";
import { CALLBACK_GRACE_MS, canSettleFromQuery, isTerminalSafaricomFailure, reconciliationIntervalForPayment, SAFARICOM_RECONCILIATION_INTERVAL_MS, SAFARICOM_RECONCILIATION_MAX_INTERVAL_MS, shouldReconcilePendingPayment } from "@/lib/print-payment-status";

describe("M-Pesa live payment reconciliation", () => {
  const now = Date.parse("2026-12-22T18:00:00.000Z");

  it("queries pending STK requests with a 30-second retry interval", () => {
    expect(SAFARICOM_RECONCILIATION_INTERVAL_MS).toBe(30_000);
    expect(shouldReconcilePendingPayment({
      status: "pending",
      checkout_request_id: "ws_CO_123",
      updated_at: new Date(now - SAFARICOM_RECONCILIATION_INTERVAL_MS).toISOString(),
    }, now)).toBe(true);
  });

  it("does not query fresh, completed or untracked attempts", () => {
    expect(shouldReconcilePendingPayment({
      status: "pending", checkout_request_id: "ws_CO_123",
      updated_at: new Date(now - 9_999).toISOString(),
    }, now)).toBe(false);
    expect(shouldReconcilePendingPayment({
      status: "paid", checkout_request_id: "ws_CO_123",
      updated_at: new Date(now - 120_000).toISOString(),
    }, now)).toBe(false);
    expect(shouldReconcilePendingPayment({
      status: "pending", updated_at: new Date(now - 120_000).toISOString(),
    }, now)).toBe(false);
  });


  it("backs off from 30 seconds to 1, 5 and 15 minutes for older pending payments", () => {
    const created = now - 20 * 60_000;
    expect(reconciliationIntervalForPayment({ created_at: new Date(now - 60_000).toISOString() }, now)).toBe(30_000);
    expect(reconciliationIntervalForPayment({ created_at: new Date(now - 5 * 60_000).toISOString() }, now)).toBe(60_000);
    expect(reconciliationIntervalForPayment({ created_at: new Date(now - 15 * 60_000).toISOString() }, now)).toBe(5 * 60_000);
    expect(reconciliationIntervalForPayment({ created_at: new Date(created).toISOString() }, now)).toBe(SAFARICOM_RECONCILIATION_MAX_INTERVAL_MS);
  });

  it("eventually retries old unresolved attempts even after updated_at has changed", () => {
    expect(shouldReconcilePendingPayment({
      status: "pending",
      checkout_request_id: "ws_CO_123",
      created_at: new Date(now - 2 * 60 * 60_000).toISOString(),
      updated_at: new Date(now - 16 * 60_000).toISOString(),
    }, now)).toBe(true);
  });

  it("releases retry locks only for a definite non-zero Safaricom result", () => {
    expect(isTerminalSafaricomFailure("1032")).toBe(true);
    expect(isTerminalSafaricomFailure("1037")).toBe(true);
    expect(isTerminalSafaricomFailure("0")).toBe(false);
    expect(isTerminalSafaricomFailure(undefined)).toBe(false);
    expect(isTerminalSafaricomFailure("4999")).toBe(false);
  });

  it("waits up to 60 seconds for the callback before settling from a successful query", () => {
    expect(CALLBACK_GRACE_MS).toBe(60_000);
    const old = { created_at: new Date(now - CALLBACK_GRACE_MS).toISOString() };
    const recent = { created_at: new Date(now - 30_000).toISOString() };
    expect(canSettleFromQuery(old, "0", now)).toBe(true);
    expect(canSettleFromQuery(recent, "0", now)).toBe(false);
    expect(canSettleFromQuery(old, "1032", now)).toBe(false);
    expect(canSettleFromQuery(old, undefined, now)).toBe(false);
  });
});
