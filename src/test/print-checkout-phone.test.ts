import { describe, expect, it } from "vitest";
import { checkoutSchema } from "@/lib/print-checkout.functions";

describe("print checkout payment phone", () => {
  it("uses the validated contact phone and strips any client-supplied alternate payment phone", () => {
    const file = {
      path: "customer-artwork/00000000-0000-4000-8000-000000000001/test.pdf",
      reservationToken: "00000000-0000-4000-8000-000000000002",
      name: "test.pdf",
      size: 1024,
      type: "application/pdf",
    };
    const result = checkoutSchema.safeParse({
      name: "Test Customer",
      email: "customer@example.com",
      privacyAcknowledged: true,
      ageConfirmation: true,
      phone: "+254 712 345 678",
      paymentPhone: "+254 799 999 999",
      fulfilment: "pickup",
      speed: "Standard",
      items: [{
        artworkFiles: [file],
        slug: "document-printing",
        name: "Document printing",
        quantity: 1,
        unit: "pages",
        selections: {},
        laminate: false,
        speed: "Standard",
        delivery: "",
        artwork: "",
        notes: "",
        width: "",
        height: "",
      }],
      artworkFiles: [file],
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.phone).toBe("254712345678");
    expect(result.data).not.toHaveProperty("paymentPhone");
  });
});
