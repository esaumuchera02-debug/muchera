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
  // Brand lockup: icon and wordmark share one baseline and are visually balanced.
  rect(48, 756, 48, 48, "0 0 0");
  add("1 1 1 RG 1.25 w 72 798 m 82 792 l 82 780 l 72 774 l 62 780 l 62 792 l h S");
  add("82 780 m 92 774 l 102 780 l 102 792 l 94 797 S");
  add("72 774 m 72 762 l 82 756 l 90 761 S");
  add("1 1 1 rg 94 798 m 94 800.2 92.2 802 90 802 c 87.8 802 86 800.2 86 798 c 86 795.8 87.8 794 90 794 c 92.2 794 94 795.8 94 798 c f");
  add("1 1 1 rg 94 762 m 94 764.2 92.2 766 90 766 c 87.8 766 86 764.2 86 762 c 86 759.8 87.8 758 90 758 c 92.2 758 94 759.8 94 762 c f");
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
