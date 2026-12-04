import { describe, expect, it } from "vitest";
import { projectChatLink, projectReference } from "@/lib/project-chat";

const id = "141d14ee-aa83-4ed5-826e-2e767be8d6e0";

describe("Project chat link", () => {
  it("opens the studio WhatsApp number with a prefilled message", () => {
    const link = projectChatLink(id, "Juice bar branding");
    expect(link.startsWith("https://wa.me/254769938095?text=")).toBe(true);
    const text = decodeURIComponent(link.split("?text=")[1] ?? "");
    expect(text).toContain("Juice bar branding");
    expect(text).toContain("141d14ee");
  });

  it("uses the same reference code shown on the project page", () => {
    expect(projectReference(id)).toBe("141d14ee");
    expect(projectReference(id)).toBe(id.slice(0, 8));
  });

  it("keeps a titled project quoted in the message", () => {
    const text = decodeURIComponent(projectChatLink(id, "Ramadan motion reel").split("?text=")[1] ?? "");
    expect(text).toContain("Ramadan motion reel");
  });
});
