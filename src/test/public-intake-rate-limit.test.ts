import { describe, expect, it } from "vitest";
import { PUBLIC_INTAKE_RATE_LIMITS } from "@/lib/public-intake-rate-limit.server";

describe("public intake rate limits", () => {
  it("limits service enquiries to ten submissions per ten minutes", () => {
    expect(PUBLIC_INTAKE_RATE_LIMITS.service_enquiry).toEqual({ maxRequests: 10, windowSeconds: 600 });
  });
  it("limits privacy data requests to five submissions per day per connection", () => {
    expect(PUBLIC_INTAKE_RATE_LIMITS.privacy_data_request).toEqual({ maxRequests: 5, windowSeconds: 86400 });
  });
  it("keeps public status lookups separate from authenticated identity OTP sends", () => {
    expect(PUBLIC_INTAKE_RATE_LIMITS.privacy_data_request_status).toEqual({ maxRequests: 10, windowSeconds: 600 });
    expect(PUBLIC_INTAKE_RATE_LIMITS.privacy_identity_otp).toEqual({ maxRequests: 20, windowSeconds: 600 });
  });
});
