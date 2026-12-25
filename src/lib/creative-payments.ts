import { z } from "zod";

export const paymentPreferences = ["discuss", "direct", "upfront", "escrow", "upwork", "fiverr"] as const;
export const paymentStages = ["not_agreed", "awaiting_funding", "funded", "final_due", "settled"] as const;
export const paymentPreferenceSchema = z.enum(paymentPreferences);
export const paymentStageSchema = z.enum(paymentStages);

export type PaymentPreference = typeof paymentPreferences[number];
export type PaymentStage = typeof paymentStages[number];

export const paymentPreferenceLabels: Record<PaymentPreference, string> = {
  discuss: "Discuss with the studio",
  direct: "50/50 payment",
  upfront: "100% upfront",
  escrow: "Escrow.com",
  upwork: "Upwork",
  fiverr: "Fiverr",
};

export const paymentStageLabels: Record<PaymentStage, string> = {
  not_agreed: "Payment not agreed",
  awaiting_funding: "Awaiting deposit or escrow funding",
  funded: "Deposit or escrow funded",
  final_due: "Final balance due",
  settled: "Payment settled",
};

export const freelanceProfiles = {
  upwork: "https://www.upwork.com/freelancers/~01693ddf17d4f92d84?mp_source=share",
  fiverr: "https://www.fiverr.com/s/61zGX5X",
} as const;

export const paymentTerms: Record<Exclude<PaymentPreference, "discuss">, { title: string; summary: string; points: string[] }> = {
  direct: {
    title: "50/50 payment",
    summary: "Pay half to begin and the remaining half at the agreed completion stage. This is a direct studio payment, not escrow.",
    points: [
      "50% commencement deposit after the scope, price and schedule are agreed in writing.",
      "The remaining 50% is due on approval, before clean master or final unwatermarked files are released.",
      "The agreed payment method and each payment are confirmed directly with the studio.",
    ],
  },
  upfront: {
    title: "100% upfront",
    summary: "Pay the full agreed project fee before work begins.",
    points: [
      "The full amount is confirmed in the written quote before payment.",
      "Work begins after the studio confirms receipt of the agreed payment.",
      "The scope, delivery schedule and revision terms remain documented in your quote.",
    ],
  },
  escrow: {
    title: "Escrow.com",
    summary: "Use an independent Escrow.com transaction for the agreed creative work.",
    points: [
      "The transaction, milestones, fees and inspection period are agreed in the quote before work begins.",
      "Work starts after Escrow.com confirms the agreed funds; releases follow the written milestone and approval terms.",
      "Escrow.com's own fees, terms and dispute process apply. Muchera does not control or process the escrow account.",
    ],
  },
  upwork: {
    title: "Upwork",
    summary: "Hire Muchera through the studio's Upwork profile.",
    points: [
      "The contract, funded milestones and payment releases are managed on Upwork.",
      "Upwork's fees, terms and dispute process apply instead of the direct studio payment schedule.",
    ],
  },
  fiverr: {
    title: "Fiverr",
    summary: "Order Muchera's creative services through Fiverr.",
    points: [
      "The order scope, delivery and revisions are agreed through the Fiverr order.",
      "Fiverr holds and releases payments under its own fees, terms and dispute process.",
    ],
  },
};

export function paymentPreferenceLabel(value: string) {
  const parsed = paymentPreferenceSchema.safeParse(value);
  return parsed.success ? paymentPreferenceLabels[parsed.data] : paymentPreferenceLabels.discuss;
}

export function paymentStageLabel(value: string) {
  const parsed = paymentStageSchema.safeParse(value);
  return parsed.success ? paymentStageLabels[parsed.data] : paymentStageLabels.not_agreed;
}
