import { describe, expect, it } from "vitest";
import { getCreativeServiceConfig } from "@/lib/creative-service-config";

describe("creative service enquiry configuration", () => {
  it("gives wedding invitations event-specific prompts and real selectable deliverables", () => {
    const config = getCreativeServiceConfig({ department: "design", slug: "wedding-invitations" } as never);
    expect(config.scopeLabel).toContain("occasion");
    expect(config.deadlineLabel).toBe("Event date *");
    expect(config.deliverables).toEqual([
      ["print_ready", "Print-ready invitation"],
      ["social_formats", "Digital invitation"],
      ["matching_cards", "Matching RSVP cards"],
    ]);
  });

  it("explains motion duration choices and aspect ratios", () => {
    const config = getCreativeServiceConfig({ department: "motion", slug: "reels-editing" } as never);
    expect(config.durations).toContain("30–60s");
    expect(config.aspectRatios).toContainEqual(["9:16", "Vertical · Reels / Shorts"]);
  });

  it("uses the shared configuration for website design and development", () => {
    const config = getCreativeServiceConfig({ department: "design", slug: "website-design-development" } as never);
    expect(config.scopeHeading).toBe("Your website requirements");
    expect(config.deadlineLabel).toBe("Target launch date *");
    expect(config.linksLabel).toContain("website");
  });
});
