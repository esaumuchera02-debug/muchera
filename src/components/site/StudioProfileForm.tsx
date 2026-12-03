import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { studioProfileDefaults, studioProfileSchema, type StudioProfile } from "@/lib/studio-profile-schema";
import { studioProfileQuery } from "@/lib/studio-profile";
import { updateStudioProfile } from "@/lib/studio-profile.functions";

export function StudioProfileForm() {
  const query = useQuery(studioProfileQuery);
  const [profile, setProfile] = useState<StudioProfile>(studioProfileDefaults);
  const [zones, setZones] = useState(studioProfileDefaults.delivery_zones.join("\n"));
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const update = useServerFn(updateStudioProfile);
  const mutation = useMutation({ mutationFn: update, onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["studio-profile"] }); } });
  useEffect(() => {
    if (!query.data) return;
    setProfile(query.data);
    setZones(query.data.delivery_zones.join("\n"));
  }, [query.data]);
  function set<K extends keyof Omit<StudioProfile, "delivery_zones">>(key: K, value: StudioProfile[K]) { setProfile(current => ({ ...current, [key]: value })); }
  return <section aria-labelledby="studio-profile-heading" className="mt-16 border-t border-line pt-10">
    <h2 id="studio-profile-heading" className="font-display text-3xl">Studio profile</h2>
    <p className="mt-3 max-w-2xl text-sm text-muted-foreground">These contact details, hours and delivery zones appear on the homepage and Contact page.</p>
    {query.isLoading ? <p className="mt-6 text-muted-foreground">Loading studio details…</p> : <form className="mt-6 grid gap-5 md:grid-cols-2" onSubmit={event => {
      event.preventDefault(); setError("");
      const candidate = { ...profile, delivery_zones: zones.split(/\n|,/).map(zone => zone.trim()).filter(Boolean) };
      const parsed = studioProfileSchema.safeParse(candidate);
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the studio details."); return; }
      mutation.mutate({ data: parsed.data });
    }}>
      <div className="space-y-2"><Label htmlFor="profile-email">Studio email</Label><Input id="profile-email" type="email" value={profile.email} onChange={e => set("email", e.target.value)} maxLength={254} required /></div>
      <div className="space-y-2"><Label htmlFor="profile-phone">Phone</Label><Input id="profile-phone" type="tel" value={profile.phone} onChange={e => set("phone", e.target.value)} maxLength={30} required /></div>
      <div className="space-y-2"><Label htmlFor="profile-whatsapp">WhatsApp number</Label><Input id="profile-whatsapp" value={profile.whatsapp_number} onChange={e => set("whatsapp_number", e.target.value)} pattern="[0-9]{7,15}" required /><p className="text-xs text-muted-foreground">Digits only, including country code; for example 254769938095.</p></div>
      <div className="space-y-2"><Label htmlFor="profile-location">Studio location</Label><Input id="profile-location" value={profile.location} onChange={e => set("location", e.target.value)} maxLength={300} required /></div>
      <div className="space-y-2"><Label htmlFor="profile-hours">Opening hours</Label><Textarea id="profile-hours" value={profile.hours} onChange={e => set("hours", e.target.value)} rows={3} maxLength={1000} required /></div>
      <div className="space-y-2"><Label htmlFor="profile-zones">Nairobi delivery zones</Label><Textarea id="profile-zones" value={zones} onChange={e => setZones(e.target.value)} rows={3} placeholder="One area per line" required /><p className="text-xs text-muted-foreground">Enter one area per line, or separate areas with commas.</p></div>
      {(error || mutation.isError) && <p role="alert" className="text-sm text-destructive md:col-span-2">{error || "Studio details could not be saved. Please try again."}</p>}
      <div className="flex flex-wrap items-center gap-4 md:col-span-2"><Button type="submit" variant="brand" size="pill" disabled={mutation.isPending}><Save />{mutation.isPending ? "Saving…" : "Save studio profile"}</Button>{mutation.isSuccess && <p role="status" className="text-sm">Studio profile saved.</p>}</div>
    </form>}
  </section>;
}
