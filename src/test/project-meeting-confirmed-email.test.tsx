import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { render } from "@react-email/render";
import { TEMPLATES } from "@/lib/email-templates/registry";

describe("Muchera Connect meeting confirmation email", () => {
  it("renders the confirmed meeting details and Zoom link", async () => {
    const template = TEMPLATES["project-meeting-confirmed"];
    if (!template) throw new Error("Missing project meeting confirmation email template");
    const html = await render(
      createElement(template.component, {
        name: "Alex",
        title: "Brand identity review",
        reference: "141d14ee",
        meetingDate: "5 Jan 2027, 11:00 AM EAT",
        duration: 45,
        timezone: "Africa/Nairobi",
        joinUrl: "https://zoom.us/j/example",
        projectUrl: "https://muchera.co.ke/projects/141d14ee",
        recipientRole: "client",
      }),
    );
    expect(html).toContain("Meeting confirmed");
    expect(html).toContain("Brand identity review");
    expect(html).toContain("5 Jan 2027, 11:00 AM EAT");
    expect(html).toContain("45 minutes");
    expect(html).toContain("https://zoom.us/j/example");
  });
});
