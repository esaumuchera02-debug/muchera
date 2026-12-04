import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { CircleAlert, Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Client Portal Sign In — MUCHERA ORIGIN" },
      {
        name: "description",
        content:
          "Sign in to submit a private project brief, track progress and receive your Muchera delivery.",
      },
      { property: "og:title", content: "Client & Studio Sign In — MUCHERA ORIGIN" },
      {
        property: "og:description",
        content: "Access your private Muchera projects, progress updates and deliveries.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

type Mode = "in" | "up" | "reset";

// Mirrors the stage names clients see on their project pages (projectStatusLabels in src/lib/project-schemas.ts).
// Kept local so this page does not pull the whole service catalogue into its bundle.
const PROJECT_STAGES = [
  "Submitted",
  "Brief review",
  "In progress",
  "Client review",
  "Delivered",
] as const;

// Ten steps from ink to paper, like the grey calibration strip printers run along a proof sheet.
const WEDGE_STEPS = Array.from({ length: 10 }, (_, i) => 0.1 + (0.9 * i) / 9);

const fieldClass =
  "h-12 rounded-xl border-line bg-paper px-4 text-base shadow-none md:text-base focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10";

function AuthPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") { setMode("reset"); setMsg(null); setSent(false); setResetSent(false); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "reset") {
      const { error } = await supabase.auth.updateUser({ password });
      setBusy(false);
      if (error) return setMsg(error.message);
      setPasswordUpdated(true);
      setPassword("");
      return;
    }
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg(error.message);
      qc.clear();
      const { data: user } = await supabase.auth.getUser();
      const role = user.user
        ? await supabase.rpc("has_role", { _user_id: user.user.id, _role: "admin" })
        : null;
      navigate({ to: role?.data === true ? "/admin" : "/projects" });
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth` },
      });
      setBusy(false);
      if (error) return setMsg(error.message);
      setSent(true);
    }
  }

  async function resetPassword() {
    if (!email.trim()) { setMsg("Enter your email address first."); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth` });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setResetSent(true);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setMsg(null);
    setSent(false);
    setResetSent(false);
    setShowPassword(false);
  }

  const signingIn = mode === "in";
  const resetting = mode === "reset";

  return (
    <section className="grid min-h-[calc(100svh-4.5rem)] lg:grid-cols-[5fr_6fr]">
      <ProofPanel />

      <div className="flex items-start justify-center px-5 py-8 sm:px-10 sm:py-14 lg:py-24">
        <div className="w-full max-w-md">
          {passwordUpdated ? (
            <div role="status" className="space-y-5"><div className="grid h-14 w-14 place-items-center rounded-full bg-paper-2"><MailCheck className="h-6 w-6" /></div><h1 className="font-display text-3xl">Password updated</h1><p className="text-muted-foreground">Your password has been changed. You can now sign in with your new password.</p><Button type="button" variant="brand" size="pill" className="w-full" onClick={() => { setPasswordUpdated(false); setMode("in"); setMsg(null); }}>Go to sign in</Button></div>
          ) : resetSent ? (
            <div role="status" className="space-y-5"><div className="grid h-14 w-14 place-items-center rounded-full bg-paper-2"><MailCheck className="h-6 w-6" /></div><h1 className="font-display text-3xl">Check your email</h1><p className="text-muted-foreground">If an account exists for {email}, a password reset link has been sent. Follow it to choose a new password.</p><Button type="button" variant="brand" size="pill" className="w-full" onClick={() => { setResetSent(false); setMsg(null); }}>Back to sign in</Button></div>
          ) : sent ? (
            <div role="status" className="space-y-6">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-paper-2">
                <MailCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-3">
                <h1 className="font-display text-4xl">Check your email</h1>
                <p className="text-muted-foreground">
                  We sent a confirmation link to{" "}
                  <span className="break-all font-medium text-ink">{email}</span>. Open it, then
                  come back here to sign in.
                </p>
              </div>
              <div className="space-y-3">
                <Button
                  type="button"
                  variant="brand"
                  size="pill"
                  className="w-full"
                  onClick={() => switchMode("in")}
                >
                  Go to sign in
                </Button>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto w-full px-0 text-muted-foreground"
                  onClick={() => setSent(false)}
                >
                  Wrong address? Use a different email
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div
                role="group"
                aria-label="Sign in or create an account"
                className="mb-10 grid grid-cols-2 rounded-full bg-paper-2 p-1"
              >
                {(["in", "up"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => switchMode(m)}
                    className={cn(
                      "h-10 cursor-pointer rounded-full text-sm font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper-2",
                      mode === m
                        ? "bg-paper text-ink shadow-sm"
                        : "text-muted-foreground hover:text-ink",
                    )}
                  >
                    {m === "in" ? "Sign in" : "Create account"}
                  </button>
                ))}
              </div>

              <form onSubmit={submit} className="space-y-6">
                <div className="space-y-3">
                  <h1 className="font-display text-4xl">
                    {resetting ? "Choose a new password" : signingIn ? "Welcome back" : "Create your account"}
                  </h1>
                  <p className="text-muted-foreground">
                    {resetting ? "Enter a new password for your Client Portal account." : signingIn ? "Sign in to follow your projects and collect your finished files." : "One account to send private briefs, follow progress and receive your files."}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    className={fieldClass}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete={signingIn ? "current-password" : "new-password"}
                      aria-describedby={signingIn ? undefined : "password-hint"}
                      className={cn(fieldClass, "pr-12")}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-paper-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {!signingIn && (
                    <p id="password-hint" className="text-sm text-muted-foreground">
                      Use at least 8 characters.
                    </p>
                  )}
                </div>

                {msg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                  >
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{msg}</span>
                  </div>
                )}

                {signingIn && <div className="-mt-3 text-right"><button type="button" onClick={resetPassword} disabled={busy} className="text-sm font-medium underline underline-offset-4 hover:text-ink disabled:opacity-50">Forgot password?</button></div>}

                <Button
                  type="submit"
                  variant="brand"
                  size="pill"
                  className="h-12 w-full"
                  disabled={busy}
                >
                  {busy && (
                    <LoaderCircle
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  )}
                  {busy
                    ? signingIn
                      ? "Signing in…"
                      : "Creating account…"
                    : signingIn
                      ? "Sign in"
                      : "Create account"}
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  Your briefs stay private to you and the studio.{" "}
                  <Link to="/privacy" className="underline underline-offset-4 hover:text-ink">
                    Privacy policy
                  </Link>
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function ProofPanel() {
  return (
    <aside className="surface-dark relative hidden flex-col justify-between overflow-hidden p-14 lg:flex xl:p-20">
      <div aria-hidden="true">
        <span className="absolute left-8 top-8 h-5 w-5 border-l border-t border-paper/30" />
        <span className="absolute right-8 top-8 h-5 w-5 border-r border-t border-paper/30" />
        <span className="absolute bottom-8 left-8 h-5 w-5 border-b border-l border-paper/30" />
        <span className="absolute bottom-8 right-8 h-5 w-5 border-b border-r border-paper/30" />
      </div>

      <div className="max-w-md space-y-5 pt-6">
        <p className="font-display text-5xl leading-[1.02] tracking-[-0.04em] xl:text-6xl">
          Every project, from brief to delivery.
        </p>
        <p className="text-lg text-silver">
          Send your brief once. Watch it move through the studio, then collect the finished files
          from the same place.
        </p>
      </div>

      <div className="space-y-10">
        <ol className="max-w-md">
          {PROJECT_STAGES.map((stage, i) => (
            <li key={stage} className="relative pb-5 pl-7 last:pb-0">
              <span
                className={cn(
                  "absolute left-0 top-[5px] h-2.5 w-2.5 rounded-full border",
                  i === 0 ? "border-paper bg-paper" : "border-paper/40",
                )}
              />
              {i < PROJECT_STAGES.length - 1 && (
                <span className="absolute -bottom-[5px] left-[4.5px] top-[15px] w-px bg-paper/20" />
              )}
              <span className={cn("text-sm leading-5", i === 0 ? "text-paper" : "text-silver")}>
                {stage}
              </span>
            </li>
          ))}
        </ol>

        <div
          aria-hidden="true"
          className="flex h-3 overflow-hidden rounded-sm border border-paper/15"
        >
          {WEDGE_STEPS.map((l) => (
            <span
              key={l}
              className="flex-1"
              style={{ backgroundColor: `oklch(${l.toFixed(3)} 0 0)` }}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
