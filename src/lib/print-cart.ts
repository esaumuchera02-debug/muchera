import { orderEstimate, orderWhatsApp, type PrintOrder } from "./print-order";
import { contact } from "./site";

export const printCartKey = "muchera-print-basket";

const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

/** A saved cart item is checkout-ready only when every artwork file has its upload reservation token. */
export function hasValidArtworkReservations(order: PrintOrder): boolean {
  return Boolean(order.artworkFiles?.length) && order.artworkFiles!.every(file => isUuid(file.reservationToken));
}
export function isPrintOrder(value: unknown): value is PrintOrder {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  const strings = ["slug", "name", "unit", "speed", "delivery", "artwork", "notes", "width", "height"];
  const artworkFilesValid = o["artworkFiles"] === undefined || (Array.isArray(o["artworkFiles"]) && o["artworkFiles"].every((file: any) => file && typeof file.path === "string" && typeof file.name === "string" && typeof file.size === "number" && typeof file.type === "string"));
  return artworkFilesValid && strings.every(key => typeof o[key] === "string") && typeof o['quantity'] === "number" && Number.isInteger(o['quantity']) && o['quantity'] > 0 && o['quantity'] <= 100000 && typeof o['laminate'] === "boolean" && o['selections'] !== null && typeof o['selections'] === "object" && !Array.isArray(o['selections']) && Object.values(o['selections']).every(v => typeof v === "string");
}
export function readPrintCart(raw: string | null): PrintOrder[] {
  try { const value: unknown = JSON.parse(raw ?? "[]"); return Array.isArray(value) ? value.filter(isPrintOrder) : []; } catch { return []; }
}
export function cartEstimate(items: PrintOrder[]) {
  const totals = items.map(item => orderEstimate({ ...item, speed: "Standard" }).total);
  return { knownTotal: totals.reduce<number>((sum, value) => sum + (value ?? 0), 0), needsQuote: totals.some(value => value === null) };
}
/** Print-product subtotal used for the free-delivery threshold; excludes Express/Rush surcharges. */
export function cartPrintSubtotal(items: PrintOrder[]) {
  const subtotals = items.map(item => orderEstimate({ ...item, speed: "Standard" }).subtotal);
  return {
    knownTotal: subtotals.reduce<number>((sum, value) => sum + (value ?? 0), 0),
    needsQuote: subtotals.some(value => value === null),
  };
}

export function cartWhatsApp(items: PrintOrder[]) {
  if (!items.length) return undefined;
  return `${contact.whatsapp}?text=${encodeURIComponent(items.map(item => new URL(orderWhatsApp(item)).searchParams.get("text") ?? "").join("\n\n"))}`;
}