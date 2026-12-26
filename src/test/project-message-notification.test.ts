import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ middleware() { return this; }, inputValidator() { return this; }, handler: (fn: unknown) => fn }),
  createMiddleware: () => ({ middleware() { return this; }, server: (fn: unknown) => fn }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: vi.fn() }));

import { notifyProjectMessage } from "@/lib/projects.functions";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

const projectId = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";
const messageId = "2d1d14ee-aa83-4ed5-826e-2e767be8d6e0";
const messageSingle = vi.fn();
const projectSingle = vi.fn();
const from = vi.fn((table: string) => ({
  select: () => ({ eq: () => ({ single: table === "project_messages" ? messageSingle : projectSingle }) }),
}));
const rpc = vi.fn();
const handler = notifyProjectMessage as unknown as (input: {
  data: { messageId: string };
  context: { userId: string; supabase: { from: typeof from; rpc: typeof rpc } };
}) => Promise<{ notificationEmail: "sent" | "suppressed" | "failed" | "skipped" }>;
const run = (isAdmin = false) => handler({
  data: { messageId },
  context: { userId: isAdmin ? "studio-user" : "client-user", supabase: { from, rpc } },
});

describe("Muchera Connect email notification recipient", () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("ADMIN_NOTIFICATION_EMAIL", "");
    messageSingle.mockResolvedValue({ data: { id: messageId, project_id: projectId, sender_id: "client-user", body: "Please review the draft.", created_at: "2026-12-25T17:00:00.000Z" }, error: null });
    projectSingle.mockResolvedValue({ data: { id: projectId, title: "Brand identity", contact_name: "Alex", contact_email: "alex@example.com", user_id: "client-user" }, error: null });
    rpc.mockImplementation(async (fn: string, args: { _user_id?: string; p_user_id?: string }) => {
      if (fn === "has_role") return { data: args._user_id === "studio-user", error: null };
      if (fn === "project_message_email_enabled") return { data: true, error: null };
      return { data: null, error: null };
    });
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: true });
  });

  it("uses the configured fallback and opens the admin Messages inbox for client messages", async () => {
    expect(await run()).toEqual({ notificationEmail: "sent" });
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-message", "mucheramodani@outlook.com", expect.objectContaining({
      templateData: expect.objectContaining({
        senderName: "Alex",
        title: "Brand identity",
        projectUrl: "https://muchera.co.ke/admin?tab=messages",
      }),
    }));
  });

  it("notifies the client at their own address when the studio sends a message", async () => {
    messageSingle.mockResolvedValue({ data: { id: messageId, project_id: projectId, sender_id: "studio-user", body: "The draft is ready.", created_at: "2026-12-25T17:00:00.000Z" }, error: null });
    expect(await run(true)).toEqual({ notificationEmail: "sent" });
    expect(rpc).toHaveBeenCalledWith("project_message_email_enabled", { p_user_id: "client-user" });
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-message", "alex@example.com", expect.objectContaining({
      templateData: expect.objectContaining({
        senderName: "Muchera studio",
        projectUrl: "https://muchera.co.ke/projects/" + projectId,
      }),
    }));
  });

  it("does not notify when the message belongs to another sender", async () => {
    messageSingle.mockResolvedValue({ data: { id: messageId, project_id: projectId, sender_id: "someone-else", body: "Private", created_at: "2026-12-25T17:00:00.000Z" }, error: null });
    expect(await run()).toEqual({ notificationEmail: "skipped" });
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });
});
