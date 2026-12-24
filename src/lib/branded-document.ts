export type BrandedDocumentLine = { label: string; value: string };
export type BrandedDocument = {
  kind: "RECEIPT" | "INVOICE" | "CONTRACT";
  number: string;
  date: string;
  recipient: string;
  email?: string;
  title: string;
  description?: string;
  lines: BrandedDocumentLine[];
  totalLabel: string;
  total: string;
  note?: string;
  studioAddress?: string;
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

/** Opens a print-ready branded document; users can save it as a PDF from the browser print dialog. */
export function downloadBrandedDocument(document: BrandedDocument) {
  const popup = window.open("", "_blank", "width=900,height=720");
  if (!popup) throw new Error("Allow pop-ups to download your document.");
  const lines = document.lines.map(line => `<div class="line"><span>${escapeHtml(line.label)}</span><strong>${escapeHtml(line.value)}</strong></div>`).join("");
  popup.document.open();
  popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(document.kind)} ${escapeHtml(document.number)} · Muchera Origin</title><style>
    *{box-sizing:border-box}body{margin:0;background:#f4f4f5;color:#151515;font:14px Arial,sans-serif}.sheet{width:210mm;min-height:297mm;margin:24px auto;padding:22mm 20mm;background:#fff}.top{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #171717;padding-bottom:22px}.brand-logo{width:92px;height:92px;object-fit:contain;display:block;background:#000}.kind{font-size:12px;letter-spacing:3px;font-weight:700}.meta{display:flex;justify-content:space-between;gap:20px;margin:32px 0}.muted{color:#686868;font-size:12px}.recipient{margin:24px 0}.recipient strong{display:block;margin-top:7px;font-size:16px}.description{white-space:pre-wrap;line-height:1.65;margin:26px 0}.lines{border-top:1px solid #ddd;margin-top:28px}.line{display:flex;justify-content:space-between;gap:20px;padding:13px 0;border-bottom:1px solid #e7e7e7}.line span{color:#666}.line strong{text-align:right}.total{display:flex;justify-content:space-between;align-items:center;background:#f4f1fa;padding:20px;margin-top:24px}.total strong{font-size:24px}.note{margin-top:22px;color:#666;font-size:12px;line-height:1.6}.footer{margin-top:60px;border-top:1px solid #ddd;padding-top:16px;color:#777;font-size:11px;line-height:1.7}
    @page{size:A4;margin:0}@media print{body{background:#fff}.sheet{margin:0;width:210mm;min-height:297mm;box-shadow:none;page-break-after:always}}
  </style></head><body><main class="sheet"><header class="top"><img class="brand-logo" src="https://muchera.co.ke/muchera-logo.svg" alt="Muchera Origin logo"><div class="kind">${escapeHtml(document.kind)}</div></header><div class="meta"><div><div class="muted">DOCUMENT NUMBER</div><strong>${escapeHtml(document.number)}</strong></div><div style="text-align:right"><div class="muted">ISSUED</div><strong>${escapeHtml(document.date)}</strong></div></div><div class="recipient"><div class="muted">BILLED TO</div><strong>${escapeHtml(document.recipient)}</strong>${document.email ? `<div class="muted" style="margin-top:5px">${escapeHtml(document.email)}</div>` : ""}</div><h1 style="font-size:25px;margin:30px 0 8px">${escapeHtml(document.title)}</h1>${document.description ? `<div class="description">${escapeHtml(document.description)}</div>` : ""}<section class="lines">${lines}</section><div class="total"><span>${escapeHtml(document.totalLabel)}</span><strong>${escapeHtml(document.total)}</strong></div>${document.note ? `<p class="note">${escapeHtml(document.note)}</p>` : ""}<footer class="footer"><strong>MUCHERA ORIGIN</strong><br>${escapeHtml(document.studioAddress || "Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi, Kenya")}<br>muchera.co.ke · Thank you for choosing Muchera.</footer></main><script>const logo=document.querySelector(".brand-logo");if(logo.complete)window.print();else{logo.addEventListener("load",()=>window.print(),{once:true});logo.addEventListener("error",()=>window.print(),{once:true});}</script></body></html>`);
  popup.document.close();
}
