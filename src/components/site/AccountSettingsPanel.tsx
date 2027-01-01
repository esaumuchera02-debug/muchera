import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Download, Globe2, KeyRound, LogOut, Mail, Moon, Sun, ShieldCheck, Trash2, UserRound, ReceiptText, LifeBuoy, Info } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const timeZones = ["Africa/Nairobi", "Africa/Kampala", "Africa/Dar_es_Salaam", "UTC", "Europe/London", "America/New_York"];
const APP_VERSION = import.meta.env.VITE_APP_VERSION || "Build version unavailable";

export function AccountSettingsPanel() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState("Africa/Nairobi");
  const [notifications, setNotifications] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const user = data.user;
      setName(String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""));
      setEmail(user.email ?? "");
      setTimezone(String(user.user_metadata?.timezone ?? "Africa/Nairobi"));
      setNotifications(user.user_metadata?.notifications_enabled !== false);
    });
    const currentTheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    setTheme(currentTheme);
    const onTheme = (event: Event) => setTheme((event as CustomEvent<"light" | "dark">).detail);
    window.addEventListener("muchera-theme-change", onTheme);
    return () => { active = false; window.removeEventListener("muchera-theme-change", onTheme); };
  }, []);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim().slice(0, 100) } });
    setBusy(false);
    if (error) toast.error("Your name could not be saved.");
    else toast.success("Name updated.");
  }

  async function changeEmail(event: FormEvent) {
    event.preventDefault();
    if (!newEmail.trim() || newEmail.trim().toLowerCase() === email.toLowerCase()) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    setBusy(false);
    if (error) toast.error("Email change could not be started.");
    else { toast.success("Check your inbox to confirm the new email address."); setNewEmail(""); }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    if (password.length < 8) { toast.error("Use at least 8 characters."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error("Password could not be updated.");
    else { toast.success("Password updated."); setPassword(""); }
  }

  async function savePreferences(next: { timezone?: string; notifications_enabled?: boolean }) {
    const patch = { timezone: next.timezone ?? timezone, notifications_enabled: next.notifications_enabled ?? notifications };
    const { error } = await supabase.auth.updateUser({ data: patch });
    if (error) toast.error("Preference could not be saved.");
    else toast.success("Preference saved.");
  }

  function changeTheme(next: "light" | "dark") {
    document.documentElement.classList.toggle("dark", next === "dark");
    window.localStorage.setItem("muchera-theme", next);
    window.dispatchEvent(new CustomEvent("muchera-theme-change", { detail: next }));
    setTheme(next);
  }

  async function signOutEverywhere() {
    setBusy(true);
    const { error } = await supabase.auth.signOut({ scope: "global" });
    setBusy(false);
    if (error) toast.error("Could not sign out all sessions. Please try again.");
    else window.location.assign("/auth");
  }

  return <section className="space-y-5" aria-labelledby="account-settings-title">
    <div><p className="client-kicker">ACCOUNT CONTROL</p><h2 id="account-settings-title" className="mt-2 font-display text-2xl sm:text-3xl">Settings</h2><p className="mt-1 text-sm text-muted-foreground">Manage your sign-in details and workspace preferences.</p></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3"><UserRound className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Personal details</h3><p className="text-xs text-muted-foreground">Update the name shown in your workspace.</p></div></div>
      <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="grid flex-1 gap-1.5"><Label htmlFor="settings-name">Full name</Label><Input id="settings-name" value={name} maxLength={100} onChange={e => setName(e.target.value)} /></div><Button type="submit" variant="brand" disabled={busy || !name.trim()}>Save name</Button></form>
      <div className="mt-5 border-t border-line pt-5"><div className="flex items-center gap-3"><Mail className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Email address</h3><p className="text-xs text-muted-foreground">Current: {email}</p></div></div><form onSubmit={changeEmail} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="grid flex-1 gap-1.5"><Label htmlFor="settings-email">New email</Label><Input id="settings-email" type="email" autoComplete="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="you@example.com" /></div><Button type="submit" variant="outline" disabled={busy || !newEmail.trim()}>Change email</Button></form><p className="mt-2 text-xs text-muted-foreground">Your email provider may require confirmation before the change takes effect.</p></div>
    </div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><KeyRound className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Password</h3><p className="text-xs text-muted-foreground">Choose a new password for your account.</p></div></div><form onSubmit={changePassword} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="grid flex-1 gap-1.5"><Label htmlFor="settings-password">New password</Label><Input id="settings-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></div><Button type="submit" variant="brand" disabled={busy || password.length < 8}>Update password</Button></form></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><Bell className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Notifications</h3><p className="text-xs text-muted-foreground">Save your account-level notification preference.</p></div></div><label className="mt-4 flex min-h-12 items-center justify-between gap-4 rounded-xl border border-line px-3"><span className="text-sm font-medium">Enable notifications</span><input type="checkbox" checked={notifications} onChange={e => { const value = e.target.checked; setNotifications(value); void savePreferences({ notifications_enabled: value }); }} className="h-5 w-5 accent-current"/></label><p className="mt-2 text-xs text-muted-foreground">This preference is saved to your account. Individual project message and email preferences may also apply.</p></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><Sun className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Appearance</h3><p className="text-xs text-muted-foreground">Choose how Muchera looks on this device.</p></div></div><div className="mt-4 flex flex-wrap gap-2"><Button type="button" variant={theme === "light" ? "brand" : "outline"} onClick={() => changeTheme("light")}><Sun className="mr-2 h-4 w-4"/>Light</Button><Button type="button" variant={theme === "dark" ? "brand" : "outline"} onClick={() => changeTheme("dark")}><Moon className="mr-2 h-4 w-4"/>Dark</Button></div></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><Globe2 className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Time zone</h3><p className="text-xs text-muted-foreground">Used for dates and times displayed in your workspace.</p></div></div><div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="grid flex-1 gap-1.5"><Label htmlFor="settings-timezone">Your time zone</Label><select id="settings-timezone" value={timezone} onChange={e => { setTimezone(e.target.value); void savePreferences({ timezone: e.target.value }); }} className="h-10 rounded-md border border-input bg-background px-3 text-sm">{timeZones.map(zone => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}</select></div></div></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><ReceiptText className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Receipts &amp; invoices</h3><p className="text-xs text-muted-foreground">Review project invoices and payment records.</p></div></div><Button asChild className="mt-4" variant="outline"><Link to="/projects" search={{ tab: "files-invoices" }}>Open invoices &amp; receipts</Link></Button></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><Download className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Your data</h3><p className="text-xs text-muted-foreground">Request a secure copy of your personal information from the Privacy Centre.</p></div></div><Button asChild className="mt-4" variant="outline"><Link to="/data-request">Request data export</Link></Button></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Security</h3><p className="text-xs text-muted-foreground">End sessions on other devices and browsers.</p></div></div><Button type="button" variant="outline" className="mt-4" disabled={busy} onClick={() => void signOutEverywhere()}><LogOut className="mr-2 h-4 w-4"/>Log out everywhere</Button></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><LifeBuoy className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Support</h3><p className="text-xs text-muted-foreground">Open a support ticket or contact the studio.</p></div></div><Button asChild className="mt-4" variant="outline"><Link to="/projects" search={{ tab: "help" }}>Contact support</Link></Button></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><Info className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Application version</h3><p className="text-xs text-muted-foreground">Build identifier: {APP_VERSION}</p></div></div></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><div className="flex items-center gap-3"><Trash2 className="h-5 w-5 text-muted-foreground"/><div><h3 className="font-semibold">Account closure</h3><p className="text-xs text-muted-foreground">Request account deletion through the Privacy Centre. This currently requires identity verification and studio processing; it is not yet instant self-service deletion.</p></div></div><Button asChild className="mt-4" variant="outline"><Link to="/data-request">Open account deletion request</Link></Button></div>

    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><h3 className="font-semibold">Plan &amp; subscription</h3><p className="mt-1 text-sm text-muted-foreground">Muchera Origin currently provides project and print services rather than a recurring customer subscription. There is no subscription plan to cancel from this account.</p></div>
    <div className="rounded-2xl border border-line bg-card p-4 sm:p-6"><h3 className="font-semibold">Profile photo</h3><p className="mt-1 text-sm text-muted-foreground">Profile photo uploads are not yet enabled for customer accounts.</p></div>
  </section>;
}
