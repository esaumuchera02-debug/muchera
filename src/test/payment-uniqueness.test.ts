import { describe, expect, it } from "vitest";
import { isUniqueConstraintViolation } from "@/lib/payment-uniqueness";

describe("payment uniqueness guard", () => {
  it("recognises PostgreSQL unique-constraint violations", () => {
    expect(isUniqueConstraintViolation({ code: "23505", message: "duplicate key" })).toBe(true);
  });
  it("does not classify unrelated or malformed errors as uniqueness conflicts", () => {
    expect(isUniqueConstraintViolation({ code: "42501" })).toBe(false);
    expect(isUniqueConstraintViolation(null)).toBe(false);
    expect(isUniqueConstraintViolation("23505")).toBe(false);
  });
});
