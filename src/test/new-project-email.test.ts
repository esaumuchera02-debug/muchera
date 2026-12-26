import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ middleware() { return this; }, inputValidator() { return this; }, handler: (fn: unknown) => fn }),
  createMiddleware: () => ({ middleware() { return this; }, server: (fn: unknown) => fn }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: vi.fn() }));

import { submitProject } from "@/lib/projects.functions";
import { projectInput } from "@/lib/project-schemas";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { template } from "@/lib/email-templates/new-project";

const id = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";
const single = vi.fn();
const insert = vi.fn(() => ({ select: () => ({ single }) }));
const from = vi.fn(() => ({ insert }));
const data = { title: "Brand identity", description: "A new brand for our Nairobi studio.", contact_name: "Alex", contact_email: "client@example.com", contact_phone: "0712345678", service_slug: "logo-design", payment_preference: "discuss" };
const handler = submitProject as unknown as (input: { data: typeof data; context: { userId: string; supabase: { from: typeof from } } }) => Promise<{ id: string; notificationEmail: "sent" | "suppressed" | "failed" }>;
const run = () => handler({ data, context: { userId: "client-user", supabase: { from } } });

describe("Studio email for new project submissions", () => {
  afterEach(() => vi.unstubAllEnvs());

  beforeEach(() => {
    vi.stubEnv("ADMIN_NOTIFICATION_EMAIL", "mucheramodani@outlook.com");
    vi.clearAllMocks();
    single.mockResolvedValue({ data: { id }, error: null });
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: true });
  });
  it("validates and saves the required client phone number with the project brief", async () => {
    expect(process.env["ADMIN_NOTIFICATION_EMAIL"]).toBe("mucheramodani@outlook.com");
    expect(projectInput.safeParse(data).success).toBe(true);
    expect(await run()).toEqual({ id, notificationEmail: "sent" });
    expect(insert).toHaveBeenCalledWith({ ...data, user_id: "client-user" });
    expect(data.contact_phone).toBe("0712345678");
    expect(sendTemplateEmail).toHaveBeenCalledWith("new-project", "mucheramodani@outlook.com", {
      idempotencyKey: `new-project:${id}`,
      replyTo: "client@example.com",
      templateData: { title: "Brand identity", name: "Alex", contactEmail: "client@example.com", serviceName: "Logo Design", reference: "141d14ee", projectUrl: "https://muchera.co.ke/admin?tab=projects" },
    });
  });
  it("uses the safe fallback when ADMIN_NOTIFICATION_EMAIL is blank", async () => {
    vi.stubEnv("ADMIN_NOTIFICATION_EMAIL", "");
    expect(await run()).toEqual({ id, notificationEmail: "sent" });
    expect(sendTemplateEmail).toHaveBeenCalledWith("new-project", "mucheramodani@outlook.com", expect.anything());
  });
  it("never notifies the studio for a failed submission", async () => {
    single.mockResolvedValue({ data: null, error: new Error("save failed") });
    await expect(run()).rejects.toThrow("We couldn't save your brief.");
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });
  it("preserves the submitted project when email fails", async () => {
    vi.mocked(sendTemplateEmail).mockRejectedValue(new Error("email failed"));
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await run()).toEqual({ id, notificationEmail: "failed" });
    expect(sendTemplateEmail).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
  it("does not retry a suppressed admin address", async () => {
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: false, reason: "recipient_suppressed" });
    expect(await run()).toEqual({ id, notificationEmail: "suppressed" });
    expect(sendTemplateEmail).toHaveBeenCalledOnce();
  });
});