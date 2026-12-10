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

/** Builds a compact, printable A4 PDF without relying on browser print dialogs. */
export function buildBrandedPdf(document: BrandedPdfDocument): Uint8Array {
  const pages: string[][] = [[]];
  let y = 790;
  const add = (command: string) => {
    if (y < 58) { pages.push([]); y = 790; }
    pages[pages.length - 1].push(command);
  };
  const text = (value: string, size = 10, bold = false, color = "0.12 0.12 0.12") => {
    add(`BT /F${bold ? 2 : 1} ${size} Tf ${color} rg 48 ${y} Td (${ascii(value)}) Tj ET`);
    y -= size + 8;
  };
  const paragraph = (value: string, size = 10, color = "0.28 0.28 0.28") => {
    for (const line of wrap(value, 92)) text(line, size, false, color);
  };
  const rule = () => { add(`0.82 0.82 0.84 RG 48 ${y} m 547 ${y} l S`); y -= 20; };

  // Official Muchera Origin mark: black square with the white geometric icon.
  add("0 0 0 rg 48 735 56 56 re f");
  add("1 1 1 RG 1.15 w 60.06 779.4 m 72.12 772.38 l 72.12 758.52 l 60.06 751.59 l 48 758.52 l 48 772.38 l h S");
  add("72.12 758.52 m 84.18 751.59 l 96.24 758.52 l 96.24 772.38 l 86.97 777.49 S");
  add("60.06 751.59 m 60.06 737.73 l 72.12 730.8 l 80.78 735.98 S");
  add("84.18 779.4 m 84.18 779.4 l S");
  // Small circular terminals in the original mark.
  add("1 1 1 rg 82.2 779.0 3.6 3.6 re f 82.2 737.0 3.6 3.6 re f");
  add("BT /F2 18 Tf 0.12 0.12 0.12 rg 118 766 Td (MUCHERA ORIGIN) Tj ET");
  add("BT /F2 8 Tf 0.42 0.42 0.46 rg 118 748 Td (DIGITAL CREATIVE SERVICES  |  NAIROBI, KENYA) Tj ET");
  y = 720;
  add(`0 0 0 rg 48 ${y} 499 2 re f`); y -= 28;
  text(document.kind, 17, true, "0.12 0.12 0.12");
  text(document.number, 10, true);
  text("ISSUED: " + document.date, 9, false, "0.42 0.42 0.46");
  y -= 8; rule();
  text("BILLED TO", 8, true, "0.42 0.42 0.46");
  text(document.recipient, 12, true);
  if (document.email) text(document.email, 9, false, "0.42 0.42 0.46");
  y -= 10;
  text(document.title, 15, true);
  if (document.description) { paragraph(document.description, 10); y -= 8; }
  if (document.rows?.length) {
    rule();
    for (const row of document.rows) {
      const wrapped = wrap(row.label, 58);
      text(wrapped[0] + (wrapped.length > 1 ? "..." : ""), 9, false, "0.42 0.42 0.46");
      text(row.value, 10, true);
      y -= 2;
    }
  }
  y -= 8; rule();
  text(document.totalLabel, 9, true, "0.42 0.42 0.46");
  text(document.total, 21, true);
  if (document.note) { y -= 10; paragraph(document.note, 9, "0.38 0.38 0.40"); }
  if (y < 85) { pages.push([]); y = 790; }
  pages[pages.length - 1].push("0.82 0.82 0.84 RG 48 64 m 547 64 l S");
  pages[pages.length - 1].push(`BT /F1 8 Tf 0.42 0.42 0.46 rg 48 44 Td (${ascii("MUCHERA ORIGIN  |  muchera.co.ke  |  Highlands Plaza, Ngara, Nairobi")}) Tj ET`);

  const objects: string[] = [];
  const addObject = (body: string) => { objects.push(body); return objects.length; };
  const catalogId = addObject("");
  const pagesId = addObject("");
  const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const boldFontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  const pageIds: number[] = [];
  for (const commands of pages) {
    const stream = commands.join("\n");
    const streamId = addObject(`<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R /F2 ${boldFontId} 0 R >> >> /Contents ${streamId} 0 R >>`);
    pageIds.push(pageId);
  }
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => id + " 0 R").join(" ")}] /Count ${pageIds.length} >>`;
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
