import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ middleware() { return this; }, inputValidator() { return this; }, handler: (fn: unknown) => fn }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: vi.fn() }));

import { convertServiceEnquiry } from "@/lib/enquiries.functions";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";

const enquiryId = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";
const projectId = "2d1d14ee-aa83-4ed5-826e-2e767be8d6e0";
const rpc = vi.fn();
const handler = convertServiceEnquiry as unknown as (input: {
  data: { enquiryId: string };
  context: { userId: string; supabase: { rpc: typeof rpc } };
}) => Promise<{ projectId: string; alreadyConverted: boolean; notificationEmail: string }>;
const run = () => handler({
  data: { enquiryId },
  context: { userId: "studio-user", supabase: { rpc } },
});

describe("Studio conversion of service enquiries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockImplementation(async (name: string) => name === "has_role"
      ? { data: true, error: null }
      : { data: { project_id: projectId, already_converted: false, contact_email: "client@example.com", contact_name: "Alex", title: "Brand identity" }, error: null });
    vi.mocked(sendTemplateEmail).mockResolvedValue({ sent: true });
  });

  it("creates a project and emails the verified client their private workspace link", async () => {
    expect(await run()).toEqual({ projectId, alreadyConverted: false, notificationEmail: "sent" });
    expect(rpc).toHaveBeenCalledWith("convert_service_enquiry_to_project", { p_enquiry_id: enquiryId });
    expect(sendTemplateEmail).toHaveBeenCalledWith("project-update", "client@example.com", expect.objectContaining({
      idempotencyKey: "enquiry-converted:" + enquiryId,
      templateData: expect.objectContaining({ projectUrl: "https://muchera.co.ke/projects/" + projectId }),
    }));
  });

  it("does not create a project for a non-admin", async () => {
    rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(run()).rejects.toThrow("Only the studio");
    expect(rpc).toHaveBeenCalledOnce();
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });

  it("does not create a project until the client has a verified account with the same email", async () => {
    rpc.mockImplementation(async (name: string) => name === "has_role"
      ? { data: true, error: null }
      : { data: null, error: { message: "The client must create an account and verify this email address before this enquiry can become a private project." } });
    await expect(run()).rejects.toThrow("create a Muchera account and verify this same email");
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });

  it("does not assign a converted project to a studio administrator account", async () => {
    rpc.mockImplementation(async (name: string) => name === "has_role"
      ? { data: true, error: null }
      : { data: null, error: { message: "This enquiry email belongs to a studio administrator. Ask the client to register and verify their own email address before conversion." } });
    await expect(run()).rejects.toThrow("studio administrator");
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });

  it("is idempotent and does not send a second conversion email", async () => {
    rpc.mockImplementation(async (name: string) => name === "has_role"
      ? { data: true, error: null }
      : { data: { project_id: projectId, already_converted: true, contact_email: "client@example.com", contact_name: "Alex", title: "Brand identity" }, error: null });
    expect(await run()).toEqual({ projectId, alreadyConverted: true, notificationEmail: "not_needed" });
    expect(sendTemplateEmail).not.toHaveBeenCalled();
  });
});
