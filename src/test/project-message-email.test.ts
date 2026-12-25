import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
const projectSingle = vi.fn();
const insert = vi.fn(() => ({ select: () => ({ single: messageSingle }) }));
const from = vi.fn((table: string) => table === "project_messages"
  ? { insert }
  : { select: () => ({ eq: () => ({ single: projectSingle }) }) });
const rpc = vi.fn();
const handler = sendProjectMessage as unknown as (input: {
  data: { projectId: string; body: string };
  context: { userId: string; supabase: { from: typeof from; rpc: typeof rpc } };
}) => Promise<{ id: string; notificationEmail: "sent" | "suppressed" | "failed" }>;
const run = (isAdmin: boolean) => handler({
  data: { projectId, body: "  Can you share the first draft?  " },
  context: { userId: isAdmin ? "studio-user" : "client-user", supabase: { from, rpc } },
});

describe("Muchera Connect message email notifications", () => {
  afterEach(() => vi.unstubAllEnvs());

  beforeEach(() => {
    vi.stubEnv("ADMIN_NOTIFICATION_EMAIL", "mucheramodani@outlook.com");
    vi.clearAllMocks();
    messageSingle.mockResolvedValue({ data: { id: messageId, created_at: "2026-12-24T10:00:00.000Z" }, error: null });
    projectSingle.mockResolvedValue({ data: { id: projectId, title: "Brand identity", user_id: "client-user", contact_name: "Alex", contact_email: "alex@example.com" }, error: null });
    rpc.mockImplementation(async (_fn: string, args: { _user_id: string }) => ({ data: args._user_id === "studio-user", error: null }));
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: true });
  });

  it("notifies the studio when a client sends a message", async () => {
    expect(await run(false)).toEqual({ id: messageId, notificationEmail: "sent" });
    expect(insert).toHaveBeenCalledWith({ project_id: projectId, sender_id: "client-user", body: "Can you share the first draft?" });
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-message", "mucheramodani@outlook.com", expect.objectContaining({
      idempotencyKey: "project-message:" + messageId,
      templateData: expect.objectContaining({ senderName: "Alex", title: "Brand identity", isMessageNotification: true }),
    }));
  });

  it("notifies the client when the studio sends a message", async () => {
    expect(await run(true)).toEqual({ id: messageId, notificationEmail: "sent" });
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-message", "alex@example.com", expect.objectContaining({
      templateData: expect.objectContaining({ senderName: "Muchera studio", name: "Alex" }),
    }));
  });

  it("keeps the saved message when email delivery fails", async () => {
    vi.mocked(sendTemplateEmail).mockRejectedValue(new Error("provider unavailable"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await run(false)).toEqual({ id: messageId, notificationEmail: "failed" });
    expect(insert).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  it("does not send to either party if the sender role lookup fails", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("role lookup failed") });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await run(false)).toEqual({ id: messageId, notificationEmail: "failed" });
    expect(sendTemplateEmail).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
