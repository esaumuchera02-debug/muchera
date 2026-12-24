import { describe, expect, it } from "vitest";
import { projectInput, projectUpdateInput, projectStatuses } from "@/lib/project-schemas";

const id = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";
describe("Private project workflow", () => {
  it("accepts a real catalogue service brief", () => {
    expect(projectInput.safeParse({ title: "Juice bar branding", description: "A logo for a new juice bar in Nairobi.", service_slug: "logo-design", contact_name: "Test Client", contact_email: "client@example.com", contact_phone: "0712345678" }).success).toBe(true);
    expect(projectInput.safeParse({ title: "Juice bar branding", description: "A logo for a new juice bar in Nairobi.", service_slug: "phone-accessories", contact_name: "Test Client", contact_email: "client@example.com" }).success).toBe(false);
  });
  it("tracks the seven stages through delivery", () => {
    expect(projectStatuses).toEqual(["submitted", "reviewing", "quoted", "in_progress", "client_review", "approved", "delivered"]);
    expect(projectUpdateInput.safeParse({ id, status: "quoted", progress_note: "Quote sent to the client", delivery_files: [], payment_stage: "not_agreed" }).success).toBe(true);
    expect(projectUpdateInput.safeParse({ id, status: "approved", progress_note: "Proof approved by the client", delivery_files: [], payment_stage: "funded" }).success).toBe(true);
    expect(projectUpdateInput.safeParse({ id, status: "invented", progress_note: "", delivery_files: [], payment_stage: "not_agreed" }).success).toBe(false);
  });
  it("requires files or a confirmation for delivery", () => {
    expect(projectUpdateInput.safeParse({ id, status: "delivered", progress_note: "", delivery_files: [], payment_stage: "not_agreed" }).success).toBe(false);
    expect(projectUpdateInput.safeParse({ id, status: "delivered", progress_note: "Delivered in person", delivery_files: [], payment_stage: "settled" }).success).toBe(true);
  });
  it("rejects delivery files belonging to another project", () => {
    expect(projectUpdateInput.safeParse({ id, status: "client_review", progress_note: "Draft ready", payment_stage: "funded", delivery_files: [{ path: `00000000-0000-4000-8000-000000000000/${id}.pdf`, name: "draft.pdf" }] }).success).toBe(false);
    expect(projectUpdateInput.safeParse({ id, status: "client_review", progress_note: "Draft ready", payment_stage: "funded", delivery_files: [{ path: `${id}/${id}.pdf`, name: "draft.pdf" }] }).success).toBe(true);
  });
});