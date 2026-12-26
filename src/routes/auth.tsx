import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CircleAlert,
  Eye,
  EyeOff,
  Fingerprint,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MailCheck,
  MoveUpRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";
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
      { property: "og:title", content: "Client Portal Sign In — MUCHERA ORIGIN" },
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

const fieldClass =
  "h-[3.35rem] rounded-2xl border-line bg-paper text-ink px-4 text-base shadow-sm transition-all duration-200 placeholder:text-muted-foreground/70 hover:border-service-accent/50 focus-visible:border-service-accent focus-visible:ring-4 focus-visible:ring-service-accent/15 md:text-sm";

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
  const [rememberEmail, setRememberEmail] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    try {
      const remembered = localStorage.getItem("muchera-auth-email");
      if (remembered) { setEmail(remembered); setRememberEmail(true); }
    } catch { /* Storage may be unavailable in private browsing. */ }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "up") setMode("up");
    const startProject = params.get("next") === "project";
    if (params.get("oauth") === "1") {
      void (async () => {
        const { data } = await supabase.auth.getUser();
        if (!data.user) return;
        qc.clear();
        const role = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
        if (role.data === true) navigate({ to: "/admin", search: { tab: "overview" } });
        else if (startProject) navigate({ to: "/projects", search: { tab: "new" } });
        else navigate({ to: "/projects" });
      })();
    }
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMsg(null);
        setSent(false);
        setResetSent(false);
        setPasswordUpdated(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, qc]);

  async function signInWithGoogle() {
    setGoogleBusy(true);
    setMsg(null);
    try {
      const { error } = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth?oauth=1${new URLSearchParams(window.location.search).get("next") === "project" ? "&next=project" : ""}`,
        extraParams: { prompt: "select_account" },
      });
      if (error) {
        setMsg(error.message);
        setGoogleBusy(false);
      }
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Google sign-in could not be started. Please try again.");
      setGoogleBusy(false);
    }
  }

  function updateRememberEmail(checked: boolean) {
    setRememberEmail(checked);
    try {
      if (checked && email.trim()) localStorage.setItem("muchera-auth-email", email.trim());
      else localStorage.removeItem("muchera-auth-email");
    } catch { /* Storage may be unavailable. */ }
  }

  const passwordScore = [password.length >= 8, /[A-Z]/.test(password) && /[a-z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
  const passwordStrength = password.length === 0 ? 0 : passwordScore;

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
      if (rememberEmail) { try { localStorage.setItem("muchera-auth-email", email.trim()); } catch {} }
      else { try { localStorage.removeItem("muchera-auth-email"); } catch {} }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg(error.message);
      qc.clear();
      const { data: user } = await supabase.auth.getUser();
      const role = user.user
        ? await supabase.rpc("has_role", { _user_id: user.user.id, _role: "admin" })
        : null;
      const startProject = new URLSearchParams(window.location.search).get("next") === "project";
      if (role?.data === true) navigate({ to: "/admin", search: { tab: "overview" } });
      else if (startProject) navigate({ to: "/projects", search: { tab: "new" } });
      else navigate({ to: "/projects" });
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth?next=project` },
      });
      setBusy(false);
      if (error) return setMsg(error.message);
      setSent(true);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setMsg("Enter your email address first.");
      return;
    }
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    setBusy(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    setResetSent(true);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setMsg(null);
    setSent(false);
    setResetSent(false);
    setPasswordUpdated(false);
    setShowPassword(false);
  }

  const signingIn = mode === "in";
  const resetting = mode === "reset";

  return (
    <section className="auth-page grid min-h-svh overflow-hidden bg-paper-2 text-ink lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.92fr)]">
      <div className="relative z-10 flex min-w-0 flex-col bg-paper px-5 py-6 text-ink sm:px-10 sm:py-9 lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <Logo className="[&_.site-brand-logo]:h-9 sm:[&_.site-brand-logo]:h-10" />
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-paper-2 px-4 py-2 text-xs font-semibold text-muted-foreground shadow-sm transition-all hover:border-service-accent/60 hover:bg-paper-2 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to website
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10 sm:py-14 lg:py-16">
          <div className="mb-8">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-paper-2 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
              <span className="h-1.5 w-1.5 rounded-full bg-service-accent shadow-[0_0_0_3px_var(--service-tint)]" />
              Secure client access
            </div>

            {passwordUpdated ? (
              <SuccessState
                icon={<MailCheck className="h-6 w-6" />}
                title="Password updated"
                description="Your new password is ready. Sign in to pick up where you left off."
                action="Back to sign in"
                onAction={() => switchMode("in")}
              />
            ) : resetSent ? (
              <SuccessState
                icon={<MailCheck className="h-6 w-6" />}
                title="Check your inbox"
                description={`If an account exists for ${email}, we’ve sent a password reset link. Follow it to choose a new password.`}
                action="Back to sign in"
                onAction={() => switchMode("in")}
              />
            ) : sent ? (
              <SuccessState
                icon={<MailCheck className="h-6 w-6" />}
                title="One last step"
                description={`We sent a confirmation link to ${email}. Open it to activate your account, then come back here to sign in.`}
                action="Go to sign in"
                onAction={() => switchMode("in")}
                secondary={
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-ink"
                  >
                    Wrong address? Change email
                  </button>
                }
              />
            ) : (
              <>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {resetting ? "Account recovery" : signingIn ? "Your workspace awaits" : "Join the studio"}
                </p>
                <h1 className="max-w-[12ch] font-display text-[2.8rem] font-semibold leading-[0.96] tracking-[-0.065em] text-ink sm:text-[3.35rem]">
                  {resetting ? "Set a new password." : signingIn ? "Good to have you back." : "Let’s get started."}
                </h1>
                <p className="mt-4 max-w-[36ch] text-sm leading-6 text-muted-foreground sm:text-[15px]">
                  {resetting
                    ? "Choose a new password for your MUCHERA ORIGIN Client Portal."
                    : signingIn
                      ? "Sign in to follow your projects, review progress and collect your finished files."
                      : "Create your account to send private briefs, follow progress and receive your files."}
                </p>
              </>
            )}
          </div>

          {!passwordUpdated && !resetSent && !sent && (
            <>
              {!resetting && (
                <div
                  role="group"
                  aria-label="Sign in or create an account"
                  className="mb-7 grid grid-cols-2 rounded-2xl border border-line bg-paper-2 p-1.5"
                >
                  {(["in", "up"] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => switchMode(m)}
                      className={cn(
                        "h-11 cursor-pointer rounded-xl text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2",
                        mode === m
                          ? "bg-ink text-paper shadow-[0_5px_16px_-8px_rgba(0,0,0,0.35)]"
                          : "text-muted-foreground hover:text-ink",
                      )}
                    >
                      {m === "in" ? "Sign in" : "Create account"}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={submit} className="space-y-5">
                {!resetting && (
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-xs font-semibold tracking-wide text-ink">
                      Email address
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        placeholder="you@example.com"
                        className={cn(fieldClass, "pl-11")}
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="password" className="text-xs font-semibold tracking-wide text-ink">
                      {resetting ? "New password" : "Password"}
                    </Label>
                    {signingIn && (
                      <button
                        type="button"
                        onClick={resetPassword}
                        disabled={busy}
                        className="text-xs font-semibold text-muted-foreground underline decoration-line underline-offset-4 transition-colors hover:text-ink disabled:opacity-50"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete={signingIn ? "current-password" : "new-password"}
                      aria-describedby={!signingIn ? "password-hint" : undefined}
                      placeholder={resetting ? "Enter your new password" : "Enter your password"}
                      className={cn(fieldClass, "pl-11 pr-12")}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(s => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-paper-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {!signingIn && (
                    <div id="password-hint" className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Make it a strong password</span><span className="font-semibold text-ink">{password.length === 0 ? "At least 8 characters" : ["", "Weak", "Fair", "Good", "Strong"][passwordStrength]}</span></div>
                      <div className="grid grid-cols-4 gap-1.5" aria-label={`Password strength: ${passwordStrength} of 4`}>
                        {[0,1,2,3].map(i => <span key={i} className={cn("h-1 rounded-full transition-colors duration-300", i < passwordStrength ? "bg-service-accent" : "bg-line")} />)}
                      </div>
                      <p className="text-[11px] leading-4 text-muted-foreground">Include uppercase and lowercase letters, a number and a symbol.</p>
                    </div>
                  )}
                  {signingIn && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-muted-foreground transition-colors hover:text-ink">
                      <input type="checkbox" checked={rememberEmail} onChange={e => updateRememberEmail(e.target.checked)} className="h-4 w-4 rounded border-line accent-black" />
                      Remember my email on this device
                    </label>
                  )}
                </div>

                {msg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                  >
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{msg}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="brand"
                  size="pill"
                  className="group h-[3.35rem] w-full justify-center gap-2 rounded-2xl bg-ink text-sm font-semibold text-paper shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-service-accent hover:text-[#071011] hover:shadow-xl"
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                      {resetting ? "Updating password…" : signingIn ? "Signing in…" : "Creating account…"}
                    </>
                  ) : (
                    <>
                      {resetting ? "Update password" : signingIn ? "Sign in to your portal" : "Create your account"}
                      <MoveUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </>
                  )}
                </Button>

                {resetting && (
                  <button
                    type="button"
                    onClick={() => switchMode("in")}
                    className="flex w-full items-center justify-center gap-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-ink"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to sign in
                  </button>
                )}

                {!resetting && (
                  <div className="relative py-1.5">
                    <div className="absolute inset-x-0 top-1/2 border-t border-line" />
                    <span className="relative mx-auto block w-fit bg-paper px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Or continue with</span>
                  </div>
                )}
                {!resetting && (
                  <Button type="button" variant="outline" onClick={signInWithGoogle} disabled={googleBusy || busy} className="h-[3.2rem] w-full gap-3 rounded-2xl border-line bg-paper-2 text-sm font-semibold text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:border-service-accent/60 hover:bg-paper">
                    {googleBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <GoogleMark />}
                    Continue with Google
                  </Button>
                )}

                <div className="flex items-start justify-center gap-2 border-t border-line pt-5 text-center text-xs leading-5 text-muted-foreground">
                  <Fingerprint className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Your briefs and project files are private to you and the studio.{" "}
                    <Link to="/privacy" className="font-medium text-ink underline underline-offset-4 hover:text-service-accent">
                      Privacy policy
                    </Link>
                  </p>
                </div>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
          MUCHERA ORIGIN <span className="mx-1.5">/</span> Independent creative studio
        </p>
      </div>

      <ProofPanel />
    </section>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]"><path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.42-.19-2.09H12v3.95h5.38a4.6 4.6 0 0 1-2 3.02v2.56h3.24c1.9-1.75 2.98-4.33 2.98-7.44Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.24-2.56c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.58-4.12H3.07v2.64A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.42 13.85a6 6 0 0 1 0-3.7V7.51H3.07a10 10 0 0 0 0 8.98l3.35-2.64Z"/><path fill="#EA4335" d="M12 5.98c1.47 0 2.79.5 3.82 1.5l2.87-2.87C16.95 2.97 14.7 2 12 2a10 10 0 0 0-8.93 5.51l3.35 2.64C7.2 7.74 9.4 5.98 12 5.98Z"/></svg>;
}

function SuccessState({
  icon,
  title,
  description,
  action,
  onAction,
  secondary,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: string;
  onAction: () => void;
  secondary?: React.ReactNode;
}) {
  return (
    <div role="status" className="space-y-5">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-service-accent/20 bg-service-tint text-service-accent">
        {icon}
      </div>
      <div className="space-y-2">
        <h1 className="font-display text-4xl font-medium tracking-[-0.05em]">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <Button type="button" variant="brand" size="pill" className="h-12 w-full rounded-full" onClick={onAction}>
        {action}
        <ArrowUpRight className="ml-1 h-4 w-4" />
      </Button>
      {secondary}
    </div>
  );
}

function ProofPanel() {
  return (
    <aside className="auth-proof relative flex min-h-[280px] flex-col justify-between overflow-hidden bg-ink px-6 py-8 text-paper sm:min-h-[320px] sm:px-10 lg:min-h-full lg:p-10 xl:p-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "linear-gradient(115deg, rgba(5,12,13,.58), rgba(5,12,13,.24)), url(https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1800&q=85)" }} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.12) 1px, transparent 1px)",
          backgroundSize: "58px 58px",
          maskImage: "linear-gradient(to bottom, black, transparent 88%)",
        }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-16 h-[26rem] w-[26rem] rounded-full border border-white/10">
        <div className="absolute inset-8 rounded-full border border-white/10" />
        <div className="absolute inset-16 rounded-full border border-white/10" />
        <div className="absolute inset-24 rounded-full bg-service-accent/15 blur-3xl" />
      </div>

      <div className="relative">
        <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">
          The client workspace
        </span>
      </div>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative my-8 max-w-xl sm:my-12 lg:my-16">
        <p className="mb-6 text-[10px] font-semibold uppercase tracking-[0.25em] text-service-accent">
          Good work. Clear progress.
        </p>
        <h2 className="max-w-[10ch] font-display text-4xl font-semibold leading-[0.98] tracking-[-0.06em] text-white sm:text-5xl xl:text-6xl">
          From first brief to final file.
        </h2>
        <p className="mt-5 max-w-md text-sm leading-7 text-white/65">
          One considered space to share your ideas, follow the work and receive everything your project needs.
        </p>
        <div className="mt-8 grid max-w-md grid-cols-3 gap-2.5">
          {[{ n: "01", t: "Share your brief" }, { n: "02", t: "Follow progress" }, { n: "03", t: "Get your files" }].map((item, i) => <motion.div key={item.n} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.12, duration: 0.5 }} className="rounded-2xl border border-white/15 bg-black/20 p-3 backdrop-blur-md"><span className="text-[9px] font-bold tracking-[0.18em] text-service-accent">{item.n}</span><p className="mt-2 text-[11px] font-medium leading-4 text-white/80">{item.t}</p></motion.div>)}
        </div>
      </motion.div>

      <div className="relative flex items-end justify-between border-t border-white/10 pt-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">MUCHERA ORIGIN</p>
          <p className="mt-1 text-[10px] text-white/75">Design · Print · Motion</p>
        </div>
        <span className="inline-flex items-center gap-2 text-[10px] text-white/75">
          Made with intention <ArrowUpRight className="h-3 w-3" />
        </span>
      </div>
    </aside>
  );
}
