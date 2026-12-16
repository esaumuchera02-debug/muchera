import { describe, expect, it } from "vitest";
import { buildBrandedPdf, type BrandedPdfDocument } from "@/lib/branded-pdf.server";

const base: BrandedPdfDocument = {
  kind: "QUOTE", number: "MUCH-Q-TEST", date: "12 Dec 2026", recipient: "Test client",
  title: "Creative project", totalLabel: "Total", total: "KES 12,345",
};
const decode = (document: BrandedPdfDocument) => new TextDecoder().decode(buildBrandedPdf(document));
const streams = (pdf: string) => [...pdf.matchAll(/\nstream\n([\s\S]*?)\nendstream/g)].map(match => match[1] ?? "");
function expectSafeBody(pdf: string) {
  const pages = streams(pdf);
  expect(pages.length).toBeGreaterThan(0);
  expect(pdf).toContain(`/Count ${pages.length}`);
  for (const page of pages) {
    const text = [...page.matchAll(/ ([\d.-]+) ([\d.-]+) Td \((.*?)\) Tj/g)];
    expect(text.length).toBeGreaterThan(0);
    for (const entry of text) {
      const y = Number(entry[2]);
      expect(y).toBeGreaterThanOrEqual(47);
      if (y !== 47) expect(y).toBeGreaterThanOrEqual(88);
      expect(y).toBeLessThanOrEqual(790);
    }
    for (const rectangle of page.matchAll(/ ([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) re f/g)) {
      expect(Number(rectangle[2])).toBeGreaterThanOrEqual(88);
    }
  }
}

describe("branded PDF pagination", () => {
  it("renders the official transparent black Muchera icon and wordmark", () => {
    const pdf = decode(base);
    expect(pdf).toContain("470 691 m 537 730 l");
    expect(pdf).toContain("717 1100 m 717 1038 l");
    expect(pdf).not.toContain("rect(48, 756, 48, 48");
  });
  it("keeps a short document on one page", () => {
    const pdf = decode({ ...base, rows: [{ label: "Design", value: "KES 12,345" }] });
    expect(streams(pdf)).toHaveLength(1);
    expectSafeBody(pdf);
  });
  it("paginates a 5000-character scope and preserves the total and final note", () => {
    const pdf = decode({ ...base, description: "Detailed scope of work. ".repeat(218).slice(0, 5000),
      rows: [{ label: "Project fee", value: "KES 12,345" }], note: "Final agreed payment terms." });
    expect(streams(pdf).length).toBeGreaterThan(1);
    expect(pdf).toContain("(KES 12,345)");
    expect(pdf).toContain("(Final agreed payment terms.)");
    expectSafeBody(pdf);
  });
  it("preserves every receipt item across pages with repeated table headings", () => {
    const rows = Array.from({ length: 100 }, (_, i) => ({ label: `Item ${i + 1}`, value: `KES ${i + 1}` }));
    const pdf = decode({ ...base, kind: "RECEIPT", rows });
    expect(streams(pdf).length).toBeGreaterThan(2);
    rows.forEach(row => expect(pdf).toContain(`(${row.label})`));
    expect(streams(pdf).filter(page => page.includes("(DESCRIPTION)")).length).toBeGreaterThan(2);
    expectSafeBody(pdf);
  });
  it("splits very long row labels and notes without overlapping the footer", () => {
    const pdf = decode({ ...base, kind: "INVOICE", rows: [{ label: "Long item description ".repeat(250) + "ROW-END", value: "KES 12,345" }],
      note: "Payment terms and delivery notes. ".repeat(250) + "NOTE-END" });
    expect(streams(pdf).length).toBeGreaterThan(3);
    expect(pdf).toContain("ROW-END");
    expect(pdf).toContain("NOTE-END");
    expectSafeBody(pdf);
  });
});