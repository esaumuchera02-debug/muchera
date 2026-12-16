export type BrandedPdfDocument = {
  kind: "QUOTE" | "INVOICE" | "RECEIPT";
  number: string;
  date: string;
  recipient: string;
  email?: string;
  title: string;
  description?: string;
  rows?: Array<{ label: string; value: string }>;
  totalLabel: string;
  total: string;
  note?: string;
};

const ascii = (value: string) => String(value ?? "")
  .normalize("NFKD")
  .replace(/[^\x20-\x7E]/g, "?")
  .replace(/\\/g, "\\\\")
  .replace(/\(/g, "\\(")
  .replace(/\)/g, "\\)");

function wrap(value: string, max = 86) {
  const words = String(value ?? "").split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (next.length > max && line) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

/** Creates a polished, monochrome A4 business document with a consistent brand header. */
export function buildBrandedPdf(document: BrandedPdfDocument): Uint8Array {
  let commands: string[] = [];
  const pages: string[][] = [commands];
  const add = (command: string) => commands.push(command);
  const textAt = (value: string, x: number, y: number, size = 10, bold = false, color = "0.12 0.12 0.12") => {
    add(`BT /F${bold ? 2 : 1} ${size} Tf ${color} rg ${x} ${y} Td (${ascii(value)}) Tj ET`);
  };
  const line = (x1: number, y1: number, x2: number, y2: number, color = "0.84 0.84 0.86", width = 0.8) => {
    add(`${color} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    add(`${color} rg ${x} ${y} ${w} ${h} re f`);
  };

  const pageHeader = () => {
  // Official Muchera mark: transparent background, black icon and wordmark.
  // Geometry mirrors the public SVG logo.
  add("q 0.085409 0 0 -0.085714 25.64 855.73 cm 0 0 0 RG 10 w 0 J 0 j");
  add("470 691 m 537 730 l 537 807 l 470 845.5 l 403 807 l 403 730 l h S");
  add("537 807 m 604 845.5 l 671 807 l 671 730 l 619.5 701.6 l S");
  add("470 845.5 m 470 922.5 l 537 961 l 585.1 930.7 l S");
  add("602 672 m 613.046 672 622 680.954 622 692 c 622 703.046 613.046 712 602 712 c 590.954 712 582 703.046 582 692 c 582 680.954 590.954 672 602 672 c S");
  add("602 900 m 613.046 900 622 908.954 622 920 c 622 931.046 613.046 940 602 940 c 590.954 940 582 931.046 582 920 c 582 908.954 590.954 900 602 900 c S");
  add("330 1100 m 330 1038 l 336 1032 l 369 1032 l 375 1038 l 375 1100 l 352.5 1032 m 352.5 1100 l S");
  add("394.5 1027 m 394.5 1088 l 401.5 1095 l 432.5 1095 l 439.5 1088 l 439.5 1027 l S");
  add("504 1032 m 459 1032 l 459 1095 l 504 1095 l S");
  add("523.5 1027 m 523.5 1100 l 568.5 1027 m 568.5 1100 l 523.5 1063.5 m 568.5 1063.5 l S");
  add("633 1032 m 588 1032 l 588 1095 l 633 1095 l 588 1063.5 m 626 1063.5 l S");
  add("652.5 1100 m 652.5 1032 l 691.5 1032 l 697.5 1038 l 697.5 1058 l 691.5 1063.5 l 652.5 1063.5 m 673.5 1063.5 l 697.5 1097 l S");
  add("717 1100 m 717 1038 l 723 1032 l 756 1032 l 762 1038 l 762 1100 l 717 1066 m 762 1066 l S Q");
  textAt("MUCHERA ORIGIN", 110, 784, 17, true);
  textAt("DIGITAL CREATIVE SERVICES", 111, 768, 8, true, "0.40 0.40 0.43");
  textAt("muchera.co.ke  |  NAIROBI, KENYA", 111, 754, 8, false, "0.40 0.40 0.43");

  // Document identity panel on the right.
  textAt(document.kind, 405, 790, 16, true);
  textAt("DOCUMENT NO.", 405, 770, 7, true, "0.45 0.45 0.48");
  textAt(document.number, 405, 757, 8, true);
  textAt("ISSUED", 405, 741, 7, true, "0.45 0.45 0.48");
  textAt(document.date, 405, 728, 8, false);
  line(48, 716, 547, 716, "0.08 0.08 0.08", 1.3);
  };
  const pageFooter = () => {
    line(48, 64, 547, 64, "0.78 0.78 0.80", 0.7);
    textAt("MUCHERA ORIGIN", 48, 47, 7, true, "0.32 0.32 0.34");
    textAt("Highlands Plaza, Ngara, Nairobi  |  muchera.co.ke", 160, 47, 7, false, "0.42 0.42 0.45");
    textAt("Thank you for your business.", 423, 47, 7, false, "0.42 0.42 0.45");
  };
  pageHeader();

  // Recipient panel.
  rect(48, 638, 499, 62, "0.96 0.96 0.965");
  textAt("BILLED TO", 62, 681, 7, true, "0.42 0.42 0.45");
  textAt(document.recipient, 62, 663, 12, true);
  if (document.email) textAt(document.email, 62, 648, 8, false, "0.40 0.40 0.43");

  let y = 610;
  const nextPage = () => {
    pageFooter();
    commands = [];
    pages.push(commands);
    pageHeader();
    y = 690;
  };
  // Keep all body content above the fixed footer, including entire total blocks.
  const ensureSpace = (height: number) => {
    if (y - height < 88) nextPage();
  };
  for (const titleLine of wrap(document.title, 60)) {
    ensureSpace(20);
    textAt(titleLine, 48, y, 14, true);
    y -= 20;
  }
  if (document.description) {
    for (const lineText of wrap(document.description, 92)) {
      ensureSpace(13);
      textAt(lineText, 48, y, 9, false, "0.32 0.32 0.34");
      y -= 13;
    }
  }
  y -= 14;

  // Item/payment breakdown in a clean two-column table.
  const tableHeader = () => {
  ensureSpace(47);
  rect(48, y - 3, 499, 22, "0.94 0.94 0.95");
  textAt("DESCRIPTION", 60, y + 4, 7, true, "0.36 0.36 0.39");
  textAt("AMOUNT", 472, y + 4, 7, true, "0.36 0.36 0.39");
  y -= 25;
  };
  tableHeader();
  for (const row of document.rows ?? []) {
    const labelLines = wrap(row.label, 65);
    const rowHeight = 22 + (labelLines.length - 1) * 12;
    if (y - Math.min(rowHeight, 555) < 88) {
      nextPage();
      tableHeader();
    }
    textAt(labelLines[0] ?? "", 60, y, 9, false);
    textAt(row.value, 472, y, 9, true);
    y -= 17;
    for (const extra of labelLines.slice(1)) {
      if (y - 17 < 88) {
        nextPage();
        tableHeader();
      }
      textAt(extra, 60, y, 8, false, "0.40 0.40 0.43");
      y -= 12;
    }
    line(60, y + 5, 535, y + 5, "0.90 0.90 0.91", 0.5);
    y -= 5;
  }

  // Total block aligned to the right, with strong hierarchy.
  ensureSpace(70);
  y -= 12;
  rect(330, y - 43, 217, 58, "0.95 0.95 0.96");
  textAt(document.totalLabel.toUpperCase(), 345, y - 5, 7, true, "0.40 0.40 0.43");
  textAt(document.total, 345, y - 29, 19, true);

  if (document.note) {
    y -= 70;
    ensureSpace(27);
    textAt("NOTE", 48, y, 7, true, "0.42 0.42 0.45");
    y -= 15;
    for (const noteLine of wrap(document.note, 92)) {
      ensureSpace(12);
      textAt(noteLine, 48, y, 8, false, "0.38 0.38 0.40");
      y -= 12;
    }
  }

  // Fixed footer gives the document a deliberate finish without excessive blank space.
  pageFooter();

  const objects: string[] = [];
  const addObject = (body: string) => { objects.push(body); return objects.length; };
  const catalogId = addObject("");
  const pagesId = addObject("");
  const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const boldFontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  const pageIds = pages.map(pageCommands => {
    const stream = pageCommands.join("\n");
    const streamId = addObject(`<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`);
    return addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R /F2 ${boldFontId} 0 R >> >> /Contents ${streamId} 0 R >>`);
  });
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, "0") + " 00000 n \n";
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
