import { describe, expect, it } from "vitest";
import { briefInput, briefMessage, resolveBrief } from "@/lib/project-brief";

const output = { service: "design/logo-design", title: "Juice bar identity", reason: "A new brand needs a mark.", summary: "Create a logo for a juice bar.", goals: ["Recognisable identity"], deliverables: ["Logo artwork"], questions: ["What is the business name?"] };

describe("Project brief validation", () => {
  it("resolves a recommendation to an existing studio service", () => {
    expect(resolveBrief(output)).toMatchObject({ department: "design", slug: "logo-design", serviceName: "Logo Design" });
  });
  it("rejects fabricated services and unrelated accessories", () => {
    expect(() => resolveBrief({ ...output, service: "design/made-up-service" })).toThrow();
    expect(() => resolveBrief({ ...output, service: "printing/phone-accessories" })).toThrow();
  });
  it("rejects malformed model output", () => {
    expect(() => resolveBrief({ ...output, goals: "not a list" })).toThrow();
  });
  it("bounds descriptions before sending them to the model", () => {
    expect(briefInput.safeParse({ description: "too short" }).success).toBe(false);
    expect(briefInput.safeParse({ description: "x".repeat(2001) }).success).toBe(false);
    expect(briefInput.safeParse({ description: "x".repeat(2000) }).success).toBe(true);
  });
  it("carries the generated brief and unanswered questions into WhatsApp", () => {
    const message = briefMessage(resolveBrief(output));
    expect(message).toContain("Service: Logo Design");
    expect(message).toContain("Recognisable identity");
    expect(message).toContain("Logo artwork");
    expect(message).toContain("What is the business name?");
  });
});