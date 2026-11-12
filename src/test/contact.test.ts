import { describe, expect, it } from "vitest";
import { contact } from "@/lib/site";
describe("Studio contact details", () => {
  it("uses the user's WhatsApp number", () => {
    expect(contact.whatsapp).toBe("https://wa.me/254769938095");
    expect(contact.phone.replace(/\D/g, "")).toBe("254769938095");
  });
  it("uses the user's Nairobi location", () => {
    expect(contact.location).toBe("Nairobi, Kenya");
  });
});