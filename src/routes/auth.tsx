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
import { supabase } from "@/integrations/supabase/client";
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
  "h-[3.35rem] rounded-2xl border-line/80 bg-paper px-4 text-base shadow-[0_1px_2px_rgba(0,0,0,0.025)] transition-all duration-200 placeholder:text-muted-foreground/55 hover:border-ink/20 focus-visible:border-ink focus-visible:ring-4 focus-visible:ring-ink/5 md:text-sm";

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
    if (new URLSearchParams(window.location.search).get("mode") === "up") setMode("up");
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
    <section className="auth-page grid min-h-svh overflow-hidden bg-[#f4f4f1] lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.92fr)]">
      <div className="relative z-10 flex min-w-0 flex-col bg-[#f8f8f6] px-5 py-6 sm:px-10 sm:py-9 lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <Logo className="[&_.site-brand-logo]:h-9 sm:[&_.site-brand-logo]:h-10" />
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-black/[0.06] bg-white/70 px-4 py-2 text-xs font-semibold text-muted-foreground shadow-sm transition-all hover:border-black/15 hover:bg-white hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to website
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10 sm:py-14 lg:py-16">
          <div className="mb-8">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-white px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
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
                <h1 className="max-w-[12ch] font-display text-[2.8rem] font-semibold leading-[0.96] tracking-[-0.065em] text-[#111] sm:text-[3.35rem]">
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
                  className="mb-7 grid grid-cols-2 rounded-2xl border border-black/[0.07] bg-[#ededeb] p-1.5"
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
                          ? "bg-[#111] text-white shadow-[0_5px_16px_-8px_rgba(0,0,0,0.55)]"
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
                    <p id="password-hint" className="text-xs leading-5 text-muted-foreground">
                      Use at least 8 characters.
                    </p>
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
                  className="group h-[3.35rem] w-full justify-center gap-2 rounded-2xl bg-[#111] text-sm font-semibold text-white shadow-[0_12px_25px_-16px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#292929] hover:shadow-[0_16px_30px_-16px_rgba(0,0,0,0.55)]"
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

      <div className="relative my-8 max-w-xl sm:my-12 lg:my-16">
        <p className="mb-6 text-[10px] font-semibold uppercase tracking-[0.25em] text-service-accent">
          Good work. Clear progress.
        </p>
        <h2 className="max-w-[10ch] font-display text-4xl font-semibold leading-[0.98] tracking-[-0.06em] sm:text-5xl xl:text-6xl">
          From first brief to final file.
        </h2>
        <p className="mt-5 max-w-md text-sm leading-7 text-white/65">
          One considered space to share your ideas, follow the work and receive everything your project needs.
        </p>

      </div>

      <div className="relative flex items-end justify-between border-t border-white/10 pt-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">MUCHERA ORIGIN</p>
          <p className="mt-1 text-[10px] text-white/40">Design · Print · Motion</p>
        </div>
        <span className="inline-flex items-center gap-2 text-[10px] text-white/45">
          Made with intention <ArrowUpRight className="h-3 w-3" />
        </span>
      </div>
    </aside>
  );
}
