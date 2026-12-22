import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// A pasted "\n" (backslash + n) outside a string renders as visible text in JSX and, in CSS,
// turns the next selector into "n.selector" so the rule silently stops matching (or breaks the build).
// These checks catch escaped newlines that were saved into source files instead of real line breaks.

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === "generated" || name === "assets") continue;
      walk(path, out);
    } else out.push(path);
  }
  return out;
}

const files = walk("src");

describe("source files contain real line breaks, not escaped ones", () => {
  it("has no escaped newline in any stylesheet", () => {
    const offenders = files
      .filter((file) => file.endsWith(".css"))
      .filter((file) => /\\n/.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("has no escaped newline between JSX tags", () => {
    // Matches "…>\n   <Tag" and "…}\n   <Tag", i.e. JSX markup glued together with a literal \n.
    // Template strings such as `a\n\nb` are fine and do not match.
    const pattern = /[>}]\\n\s{2,}[<{]/;
    const offenders = files
      .filter((file) => file.endsWith(".tsx"))
      .filter((file) => pattern.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
