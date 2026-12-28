import { describe, expect, it } from "vitest";
import { canEditProjectMessage, PROJECT_MESSAGE_EDIT_WINDOW_MS } from "@/lib/project-message-edit";

describe("canEditProjectMessage", () => {
  const sentAt = Date.parse("2026-12-28T10:00:00.000Z");

  it("allows editing before the 13-minute limit", () => {
    expect(canEditProjectMessage(new Date(sentAt).toISOString(), sentAt + 12 * 60 * 1000)).toBe(true);
  });

  it("does not allow editing at or after 13 minutes", () => {
    expect(canEditProjectMessage(new Date(sentAt).toISOString(), sentAt + PROJECT_MESSAGE_EDIT_WINDOW_MS)).toBe(false);
    expect(canEditProjectMessage(new Date(sentAt).toISOString(), sentAt + PROJECT_MESSAGE_EDIT_WINDOW_MS + 1)).toBe(false);
  });

  it("rejects invalid and future timestamps", () => {
    expect(canEditProjectMessage("not-a-date", sentAt)).toBe(false);
    expect(canEditProjectMessage(new Date(sentAt + 1).toISOString(), sentAt)).toBe(false);
  });
});
