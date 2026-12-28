import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { duration, ease } from "@/lib/motion/tokens";

const css = readFileSync(resolve(process.cwd(), "src/styles/motion.css"), "utf8");

describe("motion tokens", () => {
  it("keeps CSS durations in step with the JS tokens", () => {
    for (const [name, seconds] of Object.entries(duration)) {
      expect(css).toContain(`--m-${name}: ${Math.round(seconds * 1000)}ms;`);
    }
  });

  it("keeps CSS easings in step with the JS tokens", () => {
    for (const [name, curve] of Object.entries(ease)) {
      expect(css).toContain(`--m-ease-${name}: cubic-bezier(${curve.join(", ")});`);
    }
  });

  it("only applies entrance classes when motion is allowed", () => {
    const [beforeQuery] = css.split("@media (prefers-reduced-motion: no-preference)");
    expect(beforeQuery).not.toContain("animation:");
  });
});
