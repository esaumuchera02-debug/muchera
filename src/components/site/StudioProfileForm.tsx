import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Eye, Save, Sun, Moon, Monitor, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { studioProfileDefaults, studioProfileSchema, type StudioProfile } from "@/lib/studio-profile-schema";
import { studioProfileQuery } from "@/lib/studio-profile";
import { updateStudioProfile } from "@/lib/studio-profile.functions";

type ThemeChoice = "light" | "dark" | "system";
function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const international = digits.startsWith("254") ? digits : digits.startsWith("0") ? `254${digits.slice(1)}` : digits;
  if (international.startsWith("254") && international.length === 12) return `+254 ${international.slice(3, 6)} ${international.slice(6, 9)} ${international.slice(9)}`;
  return value.trim();
}
function whatsappDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("0") ? `254${digits.slice(1)}` : digits;
}

export function StudioProfileForm({ onDirtyChange }: { onDirtyChange?: (dirty: boolean) => void }) {
  const query = useQuery(studioProfileQuery);
  const [profile, setProfile] = useState<StudioProfile>(studioProfileDefaults);
  const [zones, setZones] = useState(studioProfileDefaults.delivery_zones.join("\n"));
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<ThemeChoice>("system");
  const qc = useQueryClient();
  const update = useServerFn(updateStudioProfile);
  const mutation = useMutation({ mutationFn: update, onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["studio-profile"] }); } });
  const candidate = useMemo(() => ({ ...profile, delivery_zones: zones.split(/\n|,/).map(zone => zone.trim()).filter(Boolean) }), [profile, zones]);
  const dirty = !!query.data && (
    candidate.email !== query.data.email || candidate.phone !== query.data.phone ||
    candidate.whatsapp_number !== query.data.whatsapp_number || candidate.location !== query.data.location ||
    candidate.hours !== query.data.hours || candidate.delivery_zones.join("\\n") !== query.data.delivery_zones.join("\\n")
  );
  useEffect(() => {
    if (!query.data) return;
    setProfile(query.data);
    setZones(query.data.delivery_zones.join("\n"));
  }, [query.data]);
  useEffect(() => {
    const saved = window.localStorage.getItem("muchera-theme");
    setTheme(saved === "dark" || saved === "light" ? saved : "system");
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<ThemeChoice>).detail;
      if (detail) setTheme(detail);
    };
    window.addEventListener("muchera-theme-change", sync);
    return () => window.removeEventListener("muchera-theme-change", sync);
  }, []);
  useEffect(() => { onDirtyChange?.(dirty); return () => onDirtyChange?.(false); }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.classList.add("admin-theme-transition");
      window.setTimeout(() => document.documentElement.classList.remove("admin-theme-transition"), 200);
      document.documentElement.classList.toggle("dark", media.matches);
      window.dispatchEvent(new CustomEvent("muchera-theme-change", { detail: "system" }));
    };
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  function set<K extends keyof Omit<StudioProfile, "delivery_zones">>(key: K, value: StudioProfile[K]) { setProfile(current => ({ ...current, [key]: value })); }
  function changeTheme(value: ThemeChoice) {
    document.documentElement.classList.add("admin-theme-transition");
    window.setTimeout(() => document.documentElement.classList.remove("admin-theme-transition"), 200);
    setTheme(value);
    if (value === "system") {
      window.localStorage.setItem("muchera-theme", "system");
      document.documentElement.classList.toggle("dark", window.matchMedia("(prefers-color-scheme: dark)").matches);
    } else {
      window.localStorage.setItem("muchera-theme", value);
      document.documentElement.classList.toggle("dark", value === "dark");
    }
    window.dispatchEvent(new CustomEvent("muchera-theme-change", { detail: value }));
  }

  return <section aria-labelledby="studio-profile-heading" className="admin-settings">
    <div className="mb-7"><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">WORKSPACE CONFIGURATION</p><h2 id="studio-profile-heading" className="mt-2 font-display text-3xl">Studio profile</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Keep the details clients see on the public Contact page accurate and up to date.</p></div>
    {query.isLoading ? <div className="admin-loading rounded-2xl border p-8 text-sm text-muted-foreground">Loading studio profile…</div> : <form className="grid gap-5" onSubmit={event => {
      event.preventDefault(); setError("");
      const parsed = studioProfileSchema.safeParse(candidate);
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the studio details."); return; }
      mutation.mutate({ data: parsed.data });
    }}>
      <section className="admin-settings-section rounded-2xl border p-5 sm:p-7"><div className="mb-5"><h3 className="font-display text-xl">Contact</h3><p className="mt-1 text-sm text-muted-foreground">How clients can reach the studio.</p></div>
        <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="profile-email">Studio email</Label><Input id="profile-email" type="email" value={profile.email} onChange={e => set("email", e.target.value)} maxLength={254} required /></div>
          <div className="space-y-2"><Label htmlFor="profile-phone">Phone number</Label><Input id="profile-phone" type="tel" value={profile.phone} onChange={e => { set("phone", e.target.value); set("whatsapp_number", whatsappDigits(e.target.value)); }} onBlur={() => set("phone", formatPhone(profile.phone))} maxLength={30} required /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="profile-whatsapp">WhatsApp number</Label><Input id="profile-whatsapp" value={profile.whatsapp_number} onChange={e => set("whatsapp_number", e.target.value.replace(/\D/g, ""))} pattern="[0-9]{7,15}" required /><p className="text-xs text-muted-foreground">Digits only, including country code. It follows the phone number automatically, but you can edit it.</p></div>
        </div>
      </section>
      <section className="admin-settings-section rounded-2xl border p-5 sm:p-7"><div className="mb-5"><h3 className="font-display text-xl">Location &amp; hours</h3><p className="mt-1 text-sm text-muted-foreground">Help visitors know where and when to find you.</p></div>
        <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="profile-location">Studio location</Label><Input id="profile-location" value={profile.location} onChange={e => set("location", e.target.value)} maxLength={300} required /></div><div className="space-y-2"><Label htmlFor="profile-hours">Opening hours</Label><Textarea id="profile-hours" value={profile.hours} onChange={e => set("hours", e.target.value)} rows={3} maxLength={1000} required /></div></div>
      </section>
      <section className="admin-settings-section rounded-2xl border p-5 sm:p-7"><div className="mb-5"><h3 className="font-display text-xl">Delivery zones</h3><p className="mt-1 text-sm text-muted-foreground">Areas served by the studio and delivery notes.</p></div><div className="space-y-2"><Label htmlFor="profile-zones">Nairobi delivery zones</Label><Textarea id="profile-zones" value={zones} onChange={e => setZones(e.target.value)} rows={3} placeholder="One area per line" required /><p className="text-xs text-muted-foreground">Enter one area per line, or separate areas with commas.</p></div></section>
      <section className="admin-settings-section rounded-2xl border p-5 sm:p-7"><div className="mb-4"><h3 className="font-display text-xl">Appearance</h3><p className="mt-1 text-sm text-muted-foreground">Choose how the workspace looks. This also updates the top-bar theme toggle.</p></div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Appearance theme">
          {([{value:"light",label:"Light",icon:Sun},{value:"dark",label:"Dark",icon:Moon},{value:"system",label:"System",icon:Monitor}] as const).map(option => <button key={option.value} type="button" aria-pressed={theme === option.value} onClick={() => changeTheme(option.value)} className={`admin-theme-option ${theme === option.value ? "is-selected" : ""}`}><option.icon className="h-5 w-5" /><span>{option.label}</span></button>)}
        </div>
      </section>
      <section className="admin-profile-preview rounded-2xl border p-5 sm:p-7"><div className="mb-4 flex items-center gap-2"><Eye className="h-4 w-4 text-[var(--admin-accent)]" /><h3 className="font-display text-xl">Public Contact preview</h3></div><div className="grid gap-4 sm:grid-cols-2"><div><p className="text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Contact</p><p className="mt-1 text-sm font-medium">{profile.email || "Studio email"}</p><p className="mt-1 text-sm font-medium">{profile.phone || "Studio phone"}</p></div><div><p className="text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Location &amp; hours</p><p className="mt-1 text-sm font-medium">{profile.location || "Studio location"}</p><p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{profile.hours || "Opening hours"}</p></div><div className="sm:col-span-2"><p className="text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Delivery zones</p><p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{candidate.delivery_zones.join(" · ") || "Delivery information"}</p></div></div></section>
      {(error || mutation.isError) && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="h-4 w-4" />{error || "Studio details could not be saved. Please try again."}</p>}
      {dirty && <div className="admin-unsaved-bar flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"><span className="text-sm font-medium">Unsaved changes</span><span className="text-xs text-muted-foreground">Save before leaving this page.</span></div>}
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" variant="brand" size="pill" disabled={!dirty || mutation.isPending}><Save className="h-4 w-4" />{mutation.isPending ? "Saving…" : mutation.isSuccess && !dirty ? <><Check className="h-4 w-4" />Saved</> : "Save studio profile"}</Button>{mutation.isSuccess && !dirty && <p role="status" className="text-sm text-[var(--admin-accent)]">Studio profile saved.</p>}</div>
    </form>}
  </section>;
}
