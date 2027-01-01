// An unsent enquiry brief kept on the visitor's own device.
// Contact details, consent ticks and attachments are deliberately never stored.
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const key = (slug: string) => `muchera-brief-draft:${slug}`;
const SKIP = new Set(["name", "email", "phone", "privacyAcknowledged", "ageConfirmation"]);

export type BriefDraft = { savedAt: number; choices: Record<string, string>; fields: Record<string, string>; checks: Record<string, string[]> };

export function readBriefFields(form: HTMLFormElement) {
  const fields: Record<string, string> = {};
  const checks: Record<string, string[]> = {};
  for (const element of Array.from(form.elements)) {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) continue;
    const { name, type } = element;
    if (!name || SKIP.has(name) || type === "file" || type === "radio") continue;
    if (type === "checkbox") { if ((element as HTMLInputElement).checked) (checks[name] ??= []).push(element.value); }
    else if (element.value) fields[name] = element.value;
  }
  return { fields, checks };
}

export function fillBriefFields(form: HTMLFormElement, draft: BriefDraft) {
  for (const element of Array.from(form.elements)) {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) continue;
    const { name, type } = element;
    if (!name || SKIP.has(name) || type === "file" || type === "radio") continue;
    if (type === "checkbox") (element as HTMLInputElement).checked = !!draft.checks[name]?.includes(element.value);
    else if (draft.fields[name] !== undefined) element.value = draft.fields[name];
  }
}

export function loadBriefDraft(slug: string): BriefDraft | null {
  try {
    const draft = JSON.parse(window.localStorage.getItem(key(slug)) ?? "null") as BriefDraft | null;
    if (!draft?.choices || !draft.fields || !draft.checks) return null;
    if (Date.now() - draft.savedAt > MAX_AGE_MS) { clearBriefDraft(slug); return null; }
    return draft;
  } catch { return null; }
}

export function saveBriefDraft(slug: string, draft: Omit<BriefDraft, "savedAt">) {
  try { window.localStorage.setItem(key(slug), JSON.stringify({ ...draft, savedAt: Date.now() })); } catch { /* storage is unavailable */ }
}

export function clearBriefDraft(slug: string) {
  try { window.localStorage.removeItem(key(slug)); } catch { /* storage is unavailable */ }
}
