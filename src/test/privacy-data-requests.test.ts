import { describe, expect, it } from "vitest";
import { privacyDataRequestSchema } from "@/lib/privacy-data-requests.functions";

const validRequest = {
  requestType: "access",
  name: "Test Customer",
  email: "customer@example.com",
  phone: "",
  recordReference: "",
  details: "Please provide a copy of the personal information linked to my order.",
  website: "",
};

describe("privacy data request validation", () => {
  it("accepts a minimal valid request", () => {
    expect(privacyDataRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it("rejects invalid email addresses and oversized details", () => {
    expect(privacyDataRequestSchema.safeParse({ ...validRequest, email: "not-an-email" }).success).toBe(false);
    expect(privacyDataRequestSchema.safeParse({ ...validRequest, details: "x".repeat(2001) }).success).toBe(false);
  });

  it("allows a honeypot value to reach the server handler for silent discard", () => {
    expect(privacyDataRequestSchema.safeParse({ ...validRequest, website: "bot-filled" }).success).toBe(true);
  });
});
