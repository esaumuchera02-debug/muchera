import { describe, expect, it } from "vitest";
import { cloudBrowserDefines } from "@/lib/cloud-build-config";

describe("Cloud browser build configuration", () => {
  it("embeds only the two public Cloud settings", () => {
    expect(cloudBrowserDefines({
      VITE_SUPABASE_URL: "https://cloud.example.test",
      VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      SUPABASE_SERVICE_ROLE_KEY: "private-test-value",
      OTHER_SECRET: "also-private",
    }, true)).toEqual({
      "import.meta.env.VITE_SUPABASE_URL": '"https://cloud.example.test"',
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": '"sb_publishable_test"',
    });
  });
  it.each([{}, { VITE_SUPABASE_URL: "https://cloud.example.test" }, {
    VITE_SUPABASE_URL: "https://cloud.example.test", VITE_SUPABASE_PUBLISHABLE_KEY: "  ",
  }])("refuses a publish build with missing public settings", env => {
    expect(() => cloudBrowserDefines(env, true)).toThrow("Cloud browser configuration is missing");
  });
  it("lets preview start while managed settings are being restored", () => {
    expect(cloudBrowserDefines({}, false)).toEqual({});
  });
});