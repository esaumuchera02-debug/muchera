import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Clock3, Loader2, LogIn, RotateCcw, Trash2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isPrintOrder, readPrintCart } from "@/lib/print-cart";
import type { PrintOrder } from "@/lib/print-order";

type SavedCart = { id: string; name: string; items: unknown; created_at: string };
const db = supabase as unknown as { from: (table: string) => any };

export function SavedPrintConfigurations({ items, onRestore }: { items: PrintOrder[]; onRestore: (items: PrintOrder[]) => void }) {
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => { if (active) setUserId(data.user?.id ?? null); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  const saved = useQuery({
    queryKey: ["saved-print-configurations", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await db.from("saved_print_carts").select("id,name,items,created_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(20);
      if (error) throw error;
      return (data ?? []) as SavedCart[];
    },
  });
  async function save() {
    setError("");
    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 80) { setError("Give this configuration a name (up to 80 characters)."); return; }
    if (!items.length || items.length > 50 || !items.every(isPrintOrder)) { setError("Your current cart cannot be saved. Check the items and try again."); return; }
    if ((saved.data?.length ?? 0) >= 20) { setError("You have 20 saved configurations. Delete one before saving another."); return; }
    setSaving(true);
    const safeItems = items.map(({ artworkFiles: _files, ...item }) => item);
    const { error } = await db.from("saved_print_carts").insert({ user_id: userId, name: cleanName, items: safeItems });
    setSaving(false);
    if (error) { setError("This configuration could not be saved. Please try again."); return; }
    setName("");
    await qc.invalidateQueries({ queryKey: ["saved-print-configurations", userId] });
  }
  async function remove(id: string) {
    const { error } = await db.from("saved_print_carts").delete().eq("id", id).eq("user_id", userId);
    if (error) { setError("This saved configuration could not be deleted."); return; }
    await qc.invalidateQueries({ queryKey: ["saved-print-configurations", userId] });
  }
  function restore(row: SavedCart) {
    const restored = readPrintCart(JSON.stringify(row.items));
    if (!restored.length) { setError("This saved configuration is no longer valid. Delete it and create a new one."); return; }
    onRestore(restored);
    setError("");
  }
  return <section className="mt-4 border-t border-line pt-4">
    <div className="flex items-center gap-2"><Bookmark className="h-4 w-4 text-muted-foreground" /><h3 className="text-sm font-semibold">Save for later</h3></div>
    {userId ? <div className="mt-3 flex gap-2"><Input value={name} onChange={event => setName(event.target.value)} maxLength={80} placeholder="Name this print configuration" aria-label="Saved configuration name" /><Button type="button" variant="outline" disabled={saving || !items.length} onClick={() => void save()}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}</Button></div> : <p className="mt-2 text-xs text-muted-foreground">Sign in to save configurations to your account and use them on another device. <Link to="/auth" className="font-semibold text-primary underline underline-offset-4">Sign in</Link></p>}
    {saved.isLoading && userId && <p className="mt-3 text-xs text-muted-foreground">Loading saved configurations…</p>}
    {saved.isError && <p role="alert" className="mt-3 text-xs text-destructive">Saved configurations could not be loaded.</p>}
    {!!saved.data?.length && <div className="mt-3 space-y-2">{saved.data.map(row => <div key={row.id} className="flex items-center gap-2 rounded-xl border border-line bg-background p-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{row.name}</p><p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground"><Clock3 className="h-3 w-3" />{new Date(row.created_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"})}</p></div><Button type="button" variant="outline" size="sm" onClick={() => restore(row)}><RotateCcw className="mr-1 h-3.5 w-3.5" />Load</Button><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${row.name}`} onClick={() => void remove(row.id)}><Trash2 className="h-4 w-4" /></Button></div>)}</div>}
    <p className="mt-2 text-[11px] text-muted-foreground">Saved specifications do not include uploaded artwork files. Reattach artwork when you place the order. Prices are recalculated at checkout.</p>
    {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
  </section>;
}
