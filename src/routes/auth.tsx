import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionLabel } from "@/components/site/SectionLabel";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Client & Studio Sign In — MUCHERA ORIGIN" },
    { name: "description", content: "Sign in to submit a private project brief, track progress and receive your Muchera delivery." },
    { property: "og:title", content: "Client & Studio Sign In — MUCHERA ORIGIN" },
    { property: "og:description", content: "Access your private Muchera projects, progress updates and deliveries." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg(error.message);
      qc.clear();
      const { data: user } = await supabase.auth.getUser();
      const role = user.user ? await supabase.rpc("has_role", { _user_id: user.user.id, _role: "admin" }) : null;
      navigate({ to: role?.data === true ? "/admin" : "/projects" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
      setBusy(false);
      setMsg(error ? error.message : "Check your email and click the confirmation link, then sign in.");
    }
  }

  return <section className="container-x flex min-h-[70vh] items-center py-16">
    <form onSubmit={submit} className="mx-auto w-full max-w-sm space-y-5">
      <SectionLabel>Client & studio access</SectionLabel>
      <h1 className="font-display text-4xl">{mode === "in" ? "Sign in" : "Create account"}</h1>
      <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} /></div>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <Button type="submit" variant="brand" size="pill" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
      <Button type="button" variant="link" className="h-auto whitespace-normal px-0 text-left" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>{mode === "in" ? "First time? Create your account" : "Already have an account? Sign in"}</Button>
    </form>
  </section>;
}
