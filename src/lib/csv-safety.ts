/** Escape a value for spreadsheet-safe CSV export. */
export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  // Excel and other spreadsheet apps may evaluate formulas after whitespace/control characters.
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
