import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ middleware() { return this; }, inputValidator() { return this; }, handler: (fn: unknown) => fn }),
  createMiddleware: () => ({ middleware() { return this; }, server: (fn: unknown) => fn }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: vi.fn() }));

import { updateProject } from "@/lib/projects.functions";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { template as projectUpdateTemplate } from "@/lib/email-templates/project-update";

const id = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";
const saved = { id, title: "Brand identity", contact_name: "Alex", contact_email: "client@example.com", status: "client_review", progress_note: "Your draft is ready for review.", updated_at: "2026-12-05T08:55:00Z" };
const single = vi.fn();
const from = vi.fn(() => ({ update: () => ({ eq: () => ({ select: () => ({ single }) }) }) }));
const rpc = vi.fn();
// The mocked builder exposes the actual handler, including authorization and save-before-send.
const handler = updateProject as unknown as (input: {
  data: { id: string; status: "client_review"; progress_note: string; payment_stage: "funded"; delivery_files: never[] };
  context: { userId: string; supabase: { rpc: typeof rpc; from: typeof from } };
}) => Promise<{ id: string; emailStatus: string }>;
const run = () => handler({ data: { id, status: "client_review", progress_note: saved.progress_note, payment_stage: "funded", delivery_files: [] }, context: { userId: "studio-user", supabase: { rpc, from } } });

describe("Emails for saved studio replies", () => {
  it("keeps the default project-update email subject and portal destination current", () => {
    expect(typeof projectUpdateTemplate.subject).toBe("function");
    expect(projectUpdateTemplate.subject(projectUpdateTemplate.previewData)).toBe("Your project has an update | MUCHERA ORIGIN");
    expect(projectUpdateTemplate.previewData.projectUrl).toBe("https://muchera.co.ke/projects");
  });
  beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockResolvedValue({ data: true, error: null });
    single.mockResolvedValue({ data: saved, error: null });
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: true });
  });
  it("sends the fixed update template to the saved client with the reply and private project link", async () => {
    expect(await run()).toEqual({ id, emailStatus: "sent" });
    expect(sendTemplateEmail).toHaveBeenCalledOnce();
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-update", "client@example.com", {
      idempotencyKey: `project-update:${id}:2026-12-05T08:55:00Z`,
      templateData: { name: "Alex", title: "Brand identity", reference: "141d14ee", status: "Client review", note: "Your draft is ready for review.", updatedAt: expect.stringContaining("EAT"), projectUrl: `https://muchera.co.ke/projects/${id}` },
    });
  });
  it("does not save or email a reply from a non-admin", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(run()).rejects.toThrow("Only the studio");
    expect(from).not.toHaveBeenCalled();
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });
  it("does not send an email when the reply fails to save", async () => {
    single.mockResolvedValue({ data: null, error: new Error("save failed") });
    await expect(run()).rejects.toThrow("could not be saved");
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });
  it("keeps a saved reply successful if email sending fails, without retrying", async () => {
    vi.mocked(sendTemplateEmail).mockRejectedValue(new Error("rate limited"));
    expect(await run()).toEqual({ id, emailStatus: "failed" });
    expect(sendTemplateEmail).toHaveBeenCalledOnce();
  });
  it("respects suppressed recipients without retries", async () => {
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: false, reason: "recipient_suppressed" });
    expect(await run()).toEqual({ id, emailStatus: "suppressed" });
    expect(sendTemplateEmail).toHaveBeenCalledOnce();
  });
  it("uses the current default update email when the progress note is empty", async () => {
    single.mockResolvedValue({ data: { ...saved, progress_note: "" }, error: null });
    expect(await run()).toEqual({ id, emailStatus: "sent" });
    expect(sendTemplateEmail).toHaveBeenCalledOnce();
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-update", "client@example.com", expect.objectContaining({
      templateData: expect.objectContaining({
        note: "Project progress has been updated to Client review. Sign in to your project portal to review the latest details.",
      }),
    }));
  });
});