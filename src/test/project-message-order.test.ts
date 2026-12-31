import { describe, expect, it } from "vitest";
import { isProjectMessageNewer } from "@/lib/project-message-order";

describe("isProjectMessageNewer", () => {
  it("prefers a later timestamp", () => {
    expect(isProjectMessageNewer(
      { id: "00000000-0000-0000-0000-000000000002", created_at: "2026-12-31T10:00:01.000Z" },
      { id: "00000000-0000-0000-0000-000000000003", created_at: "2026-12-31T10:00:00.000Z" },
    )).toBe(true);
  });

  it("uses the message ID as a stable tie-breaker for equal timestamps", () => {
    const current = { id: "00000000-0000-0000-0000-000000000002", created_at: "2026-12-31T10:00:00.000Z" };
    expect(isProjectMessageNewer({ ...current, id: "00000000-0000-0000-0000-000000000003" }, current)).toBe(true);
    expect(isProjectMessageNewer(current, { ...current, id: "00000000-0000-0000-0000-000000000003" })).toBe(false);
  });

  it("rejects invalid candidate timestamps and replaces invalid current timestamps", () => {
    const valid = { id: "00000000-0000-0000-0000-000000000001", created_at: "2026-12-31T10:00:00.000Z" };
    expect(isProjectMessageNewer({ ...valid, created_at: "invalid" }, valid)).toBe(false);
    expect(isProjectMessageNewer(valid, { ...valid, created_at: "invalid" })).toBe(true);
  });
});
