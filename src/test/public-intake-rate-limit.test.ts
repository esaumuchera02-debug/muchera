import { describe, expect, it } from "vitest";
import { PUBLIC_INTAKE_RATE_LIMITS } from "@/lib/public-intake-rate-limit.server";

describe("public intake rate limits", () => {
  it("limits service enquiries to three submissions per ten minutes", () => {
    expect(PUBLIC_INTAKE_RATE_LIMITS.service_enquiry).toEqual({ maxRequests: 3, windowSeconds: 600 });
  });
  it("limits privacy data requests to five submissions per day per connection", () => {
    expect(PUBLIC_INTAKE_RATE_LIMITS.privacy_data_request).toEqual({ maxRequests: 5, windowSeconds: 86400 });
  });
});
