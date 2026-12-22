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
  it("prints the M-PESA Buy Goods Till in the payment breakdown", () => {
    const pdf = decode({ ...base, rows: [{ label: "M-PESA Buy Goods Till", value: "4713044" }] });
    expect(pdf).toContain("(M-PESA Buy Goods Till)");
    expect(pdf).toContain("(4713044)");
    expectSafeBody(pdf);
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

  it("keeps a long custom offer scope, all priced services, total and note visible across pages", () => {
    const rows = [
      { label: "Discovery and research", value: "KES 12,000" },
      { label: "Brand strategy and positioning", value: "KES 8,500" },
      { label: "Primary logo concepts and refinement", value: "KES 18,000" },
      { label: "Secondary logo suite", value: "KES 9,500" },
      { label: "Colour and typography system", value: "KES 11,000" },
      { label: "Brand guidelines document", value: "KES 14,500" },
      { label: "Business card and letterhead artwork", value: "KES 5,500" },
      { label: "Social media templates", value: "KES 10,800" },
      { label: "Campaign key visual and adaptations", value: "KES 9,000" },
      { label: "Website UI design", value: "KES 42,000" },
      { label: "Responsive layouts", value: "KES 12,500" },
      { label: "Content formatting and optimisation", value: "KES 8,500" },
      { label: "SEO metadata setup", value: "KES 6,500" },
      { label: "Source files and handover", value: "KES 7,500" },
      { label: "Production support", value: "KES 4,000" },
      { label: "Post-delivery support", value: "KES 3,000" },
    ];
    const pdf = decode({
      ...base,
      kind: "QUOTE",
      number: "MO-CO-QA-LONG",
      title: "Integrated Brand Identity and Digital Launch",
      description: "Detailed scope of work, approvals, production stages, accessibility checks, responsive adaptations, source-file preparation, client review, revision rounds and handover. ".repeat(70),
      rows: [...rows, { label: "Subtotal", value: "KES 182,800" }, { label: "Discount", value: "-KES 5,000" }],
      totalLabel: "TOTAL OFFER",
      total: "KES 177,800",
      note: "SCOPE NOTE: Work starts after written approval and the agreed initial payment. Two consolidated revision rounds are included. Third-party licences, hosting, paid media, printing, delivery and out-of-scope changes are excluded unless separately quoted. Editable source files are handed over after full payment. Offer valid for 14 calendar days.",
    });
    expect(streams(pdf).length).toBeGreaterThan(1);
    rows.forEach(row => expect(pdf).toContain("(" + row.label + ")"));
    expect(pdf).toContain("(KES 182,800)");
    expect(pdf).toContain("(-KES 5,000)");
    expect(pdf).toContain("(KES 177,800)");
    expect(streams(pdf).some(page => page.includes("(KES 177,800)"))).toBe(true);
    expect(streams(pdf).at(-1)).toContain("(source files are handed over after full payment. Offer valid for 14 calendar days.)");
    expectSafeBody(pdf);
  });

  it("keeps all 32 print-order items, charges, grand total and production note visible", () => {
    const rows = Array.from({ length: 32 }, (_, index) => ({
      label: "Print item " + String(index + 1).padStart(2, "0") + ": " + [
        "A4 full-colour flyers", "A5 double-sided brochures", "A3 event posters", "Business cards",
        "Certificate prints", "Letterhead sheets", "Product labels", "Presentation folders",
      ][index % 8],
      value: "KES " + ((index + 1) * 125).toLocaleString("en-KE"),
    }));
    const pdf = decode({
      ...base,
      kind: "INVOICE",
      number: "MOR-QA-PRINT-32",
      title: "Multi-item Print Production Order",
      description: "32 line items covering flyers, brochures, posters, business cards, certificates, stationery, labels and folders.",
      rows: [...rows, { label: "Print subtotal", value: "KES 66,000" }, { label: "Delivery", value: "KES 450" }, { label: "Express turnaround", value: "KES 500" }],
      totalLabel: "TOTAL DUE",
      total: "KES 66,950",
      note: "ORDER NOTE: Confirm artwork dimensions, bleed, colour mode, spelling and quantities before production. Customer-supplied artwork is printed as approved. Report shortages or print defects within 48 hours with photographs and the order reference.",
    });
    expect(streams(pdf).length).toBeGreaterThan(1);
    rows.forEach(row => expect(pdf).toContain("(" + row.label + ")"));
    expect(pdf).toContain("(Print subtotal)");
    expect(pdf).toContain("(KES 66,000)");
    expect(pdf).toContain("(KES 66,950)");
    expect(streams(pdf).at(-1)).toContain("(defects within 48 hours with photographs and the order reference.)");
    expect(streams(pdf).some(page => page.includes("(KES 66,950)"))).toBe(true);
    expectSafeBody(pdf);
  });

});
