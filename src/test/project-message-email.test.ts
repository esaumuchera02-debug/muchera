import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ middleware() { return this; }, inputValidator() { return this; }, handler: (fn: unknown) => fn }),
  createMiddleware: () => ({ middleware() { return this; }, server: (fn: unknown) => fn }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: vi.fn() }));

import { sendProjectMessage } from "@/lib/projects.functions";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

const projectId = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";
const messageId = "2d1d14ee-aa83-4ed5-826e-2e767be8d6e0";
const messageSingle = vi.fn();
const insert = vi.fn(() => ({ select: () => ({ single: messageSingle }) }));
const from = vi.fn(() => ({ insert }));
const handler = sendProjectMessage as unknown as (input: {
  data: { projectId: string; body: string };
  context: { userId: string; supabase: { from: typeof from } };
}) => Promise<{ id: string; project_id: string; sender_id: string; body: string; created_at: string }>;

const run = () => handler({
  data: { projectId, body: "Can you share the first draft?" },
  context: { userId: "client-user", supabase: { from } },
});

describe("Muchera Connect message persistence", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    messageSingle.mockResolvedValue({
      data: { id: messageId, project_id: projectId, sender_id: "client-user", body: "Can you share the first draft?", created_at: "2026-12-24T10:00:00.000Z" },
      error: null,
    });
  });

  it("persists and returns the message without waiting for email delivery", async () => {
    await expect(run()).resolves.toMatchObject({
      id: messageId,
      project_id: projectId,
      sender_id: "client-user",
      body: "Can you share the first draft?",
    });
    expect(insert).toHaveBeenCalledWith({
      project_id: projectId,
      sender_id: "client-user",
      body: "Can you share the first draft?",
      kind: "text",
    });
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });

  it("fails only when the message itself cannot be saved", async () => {
    messageSingle.mockResolvedValue({ data: null, error: new Error("database unavailable") });
    await expect(run()).rejects.toThrow("Message not sent. Check your connection and try again.");
  });
});
