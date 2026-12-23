import { useMemo, useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Download, Share2, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMucheraWrapped } from "@/lib/wrapped.functions";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";
import { wrappedPeriod } from "@/lib/wrapped-year";

export const Route = createFileRoute("/wrapped")({
  staticData: { sitemap: "exclude-subtree" },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: async () => {
    const { data } = await supabase.auth.getUser();
    if (!isVerifiedSupabaseUser(data.user)) {
      return {
        verificationRequired: true as const,
        email: data.user?.email ?? null,
        year: wrappedPeriod().year,
      };
    }
    return getMucheraWrapped({ data: {} });
  },
  head: () => ({
    meta: [
      { title: "Muchera Wrapped | Muchera Origin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MucheraWrappedPage,
});

type Personal = {
  activities: number;
  orders: number;
  projects: number;
  offers: number;
  pages: number;
  spentKes: number;
  favouriteMonth: string | null;
};

const fmt = (n: number) => n.toLocaleString("en-KE");
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function personaFor(p: Personal) {
  if (p.activities === 0)
    return { name: "The Fresh Start", line: "Your next big idea can start here." };
  if (p.pages >= 500)
    return { name: "The Page Machine", line: "When there is paper to move, you move it." };
  if (p.projects + p.offers > p.orders)
    return { name: "The Creator", line: "You bring the ideas that need a studio." };
  if (p.activities >= 10)
    return { name: "The Regular", line: "We probably know your brand colours by heart." };
  if (p.projects + p.offers > 0 && p.orders > 0)
    return { name: "The Brand Builder", line: "Designed, printed and out in the world." };
  return { name: "The Print Pro", line: "Your ideas look best on paper." };
}

function downloadCard(p: Personal, year: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = (value: string, y: number, size: number, color = "#071011") => {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px "Space Grotesk", sans-serif`;
    ctx.fillText(value, 110, y, 860);
  };
  ctx.fillStyle = "#071011";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#65cbd0";
  ctx.fillRect(84, 224, 940, 1500);
  ctx.fillStyle = "#fff";
  ctx.fillRect(56, 196, 940, 1500);
  text("MUCHERA ORIGIN", 310, 56);
  text(`WRAPPED ${year}`, 375, 34, "#1d7c82");
  text(personaFor(p).name, 530, 84);
  const rows: Array<[string, string]> = [
    ["ORDERS, PROJECTS & OFFERS", fmt(p.activities)],
    ["PAGES & COPIES", fmt(p.pages)],
    ["CREATIVE PROJECTS & OFFERS", fmt(p.projects + p.offers)],
    ["BUSIEST MONTH", p.favouriteMonth ?? "Still to come"],
  ];
  rows.forEach(([label, value], i) => {
    text(label, 700 + i * 210, 32, "#666");
    text(value, 800 + i * 210, 84);
  });
  text("muchera.co.ke", 1640, 40, "#1d7c82");
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `muchera-wrapped-${year}.png`;
  a.click();
}

function MucheraWrappedPage() {
  const data = Route.useLoaderData() as any;
  if (data.verificationRequired)
    return <WrappedVerificationPrompt email={data.email} year={data.year} />;
  return <MucheraWrappedStories data={data} />;
}

function WrappedVerificationPrompt({ email, year }: { email: string | null; year: number }) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const resend = async () => {
    if (!email || sending) return;
    setSending(true);
    setMessage("");
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setMessage(
      error
        ? error.message
        : "Verification email sent. Open the latest message from your inbox and follow its confirmation link, then return here.",
    );
    setSending(false);
  };
  return (
    <main className="grid min-h-[75svh] place-items-center bg-[#071011] px-4 py-10 text-white">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10">
        <div className="text-xs font-bold tracking-[.24em] text-[#65cbd0]">
          MUCHERA WRAPPED · {year}
        </div>
        <h1 className="mt-5 text-3xl font-black md:text-4xl">One quick verification first.</h1>
        <p className="mt-4 text-sm leading-6 text-white/70">
          Your personal recap is linked to your customer account. Confirm the email address on that
          account so we can show your own activity privately.
        </p>
        {email && (
          <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">
            {email}
          </p>
        )}
        {email && (
          <button
            type="button"
            onClick={resend}
            disabled={sending}
            className="mt-5 w-full rounded-full bg-white px-5 py-3 text-sm font-bold text-black disabled:opacity-50"
          >
            {sending ? "Sending…" : "Resend verification email"}
          </button>
        )}
        {!email && (
          <p className="mt-5 text-sm text-amber-200">
            This account has no email address available for verification. Sign in with the customer
            account that has your verified email.
          </p>
        )}
        {message && (
          <p role="status" className="mt-4 text-sm text-[#a5e3e6]">
            {message}
          </p>
        )}
        <a
          href="/auth"
          className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4"
        >
          Return to sign in
        </a>
      </section>
    </main>
  );
}

function MucheraWrappedStories({ data }: { data: any }) {
  const [index, setIndex] = useState(0);
  const [businessView, setBusinessView] = useState(false);
  const reduceMotion = useReducedMotion();
  const p: Personal = data.personal;
  const year: number = data.year;
  const persona = personaFor(p);
  const creative = p.projects + p.offers;
  const stories = useMemo(
    () => [
      {
        tone: "bg-[#071011] text-white",
        eyebrow: `Your ${year}, wrapped`,
        title: "You made this year count.",
        value: "",
        note: "Tap to see what we made together.",
      },
      {
        tone: "bg-[#65cbd0] text-[#071011]",
        eyebrow: "Orders, projects and offers",
        title: p.activities ? "You showed up" : "Your first project awaits.",
        value: fmt(p.activities),
        note: `${plural(p.activities, "time", "times")} this year.`,
      },
      ...(p.pages
        ? [
            {
              tone: "bg-white text-[#071011]",
              eyebrow: "The big number",
              title: "Off the press:",
              value: fmt(p.pages),
              note: `${plural(p.pages, "page or copy", "pages and copies")}, based on your order details.`,
            },
          ]
        : []),
      ...(creative
        ? [
            {
              tone: "bg-[#071011] text-white",
              eyebrow: "Creative momentum",
              title: "You dreamed up",
              value: fmt(creative),
              note: `creative ${plural(creative, "project or offer", "projects and offers")} with the studio.`,
            },
          ]
        : []),
      ...(p.favouriteMonth
        ? [
            {
              tone: "bg-[#65cbd0] text-[#071011]",
              eyebrow: "Your busiest month",
              title: p.favouriteMonth,
              value: "",
              note: "You kept the studio on its toes.",
            },
          ]
        : []),
      {
        tone: "bg-white text-[#071011]",
        eyebrow: "Your creative persona",
        title: persona.name,
        value: "",
        note: persona.line,
      },
    ],
    [p, year, creative, persona.name, persona.line],
  );
  const total = stories.length + 1;
  const current = stories[index] ?? stories[0]!;
  const last = index === total - 1;
  const business = data.business;
  const go = (step: number) => setIndex((i) => Math.min(total - 1, Math.max(0, i + step)));
  const share = async () => {
    const text = `My Muchera Wrapped ${year}: I'm ${persona.name}. #MucheraWrapped${year}`;
    const url = window.location.origin;
    try {
      if (navigator.share)
        await navigator.share({ title: `My Muchera Wrapped ${year}`, text, url });
      else await navigator.clipboard.writeText(`${text} ${url}`);
    } catch {
      /* the visitor closed the share sheet */
    }
  };
  return (
    <main className="min-h-[calc(100svh-5rem)] bg-[#071011] px-4 py-8 text-white md:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Muchera Origin
          </a>
          <div className="text-xs font-semibold tracking-[.24em] text-[#65cbd0]">
            MUCHERA WRAPPED · {year}
          </div>
          {data.isAdmin && (
            <button
              onClick={() => setBusinessView((v) => !v)}
              className="rounded-full border border-white/20 px-4 py-2 text-sm"
            >
              {businessView ? "My personal recap" : "Business owner recap"}
            </button>
          )}
        </header>
        {businessView && business ? (
          <section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]">
            <div className="rounded-3xl bg-gradient-to-br from-[#1d7c82] via-[#11383b] to-[#071011] p-7 md:p-10">
              <Trophy className="mb-8 h-9 w-9 text-[#65cbd0]" />
              <p className="text-sm font-bold tracking-[.2em] text-[#a5e3e6]">
                PRIVATE OWNER RECAP
              </p>
              <h1 className="mt-4 text-4xl font-black md:text-6xl">
                Your year, built page by page.
              </h1>
              <p className="mt-4 text-white/70">
                Business-wide figures from recorded Muchera print orders in {year}.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["All activities", business.activities],
                ["Print orders", business.orders],
                ["Creative projects", business.projects],
                ["Funded creative projects", business.fundedProjects],
                ["Custom offers", business.offers],
                ["Walk-in quick sales", business.quickSales],
                ["Pages & copies", business.pages.toLocaleString("en-KE")],
                ["Collected (KES)", business.collectedKes.toLocaleString("en-KE")],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="rounded-3xl border border-white/10 bg-white/[.06] p-5"
                >
                  <p className="text-sm text-white/60">{label}</p>
                  <p className="mt-3 text-3xl font-black md:text-4xl">{value}</p>
                </div>
              ))}
              <div className="col-span-2 rounded-3xl border border-white/10 bg-white/[.06] p-5">
                <p className="mb-4 text-sm text-white/60">Monthly order activity</p>
                <div className="flex h-40 items-end gap-2">
                  {business.monthly.map(([month, count]: [string, number]) => (
                    <div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#1d7c82] to-[#65cbd0]"
                        style={{
                          height: `${Math.max(8, (count / Math.max(1, ...business.monthly.map((x: any) => x[1]))) * 112)}px`,
                        }}
                      />
                      <span className="text-[10px] text-white/60">{month}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm text-[#a5e3e6]">
                  Busiest month: {business.busiestMonth ?? "No orders recorded"}
                </p>
                {business.dataNote && (
                  <p className="mt-2 text-xs text-amber-200">{business.dataNote}</p>
                )}
                <p className="mt-2 text-xs text-white/45">{business.collectionNote}</p>
              </div>
            </div>
          </section>
        ) : (
          <div className="mx-auto w-full max-w-md">
            <section
              aria-roledescription="carousel"
              aria-label={`Your ${year} recap`}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") go(1);
                if (e.key === "ArrowLeft") go(-1);
              }}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("button")) return;
                const r = e.currentTarget.getBoundingClientRect();
                go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
              }}
              className={`relative flex min-h-[560px] select-none flex-col overflow-hidden rounded-[2rem] p-7 ${last ? "bg-[#65cbd0] text-[#071011]" : current.tone}`}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-20 h-64 w-64 rotate-45 border-[14px] border-[#65cbd0]/40"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full border-[14px] border-current opacity-10"
              />
              <div className="relative flex gap-1.5">
                {Array.from({ length: total }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full bg-current ${i <= index ? "" : "opacity-25"}`}
                  />
                ))}
              </div>
              <p className="relative mt-5 font-display text-sm font-bold">
                MUCHERA ORIGIN <span className="font-medium opacity-60">Wrapped {year}</span>
              </p>
              <motion.div
                key={index}
                aria-live="polite"
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="relative flex flex-1 flex-col justify-center py-8"
              >
                {last ? (
                  <div className="rounded-3xl bg-white p-6 text-[#071011] shadow-[10px_10px_0_#071011]">
                    <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">
                      Your year
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-bold">{persona.name}</h2>
                    <dl className="mt-5 grid grid-cols-2 gap-4">
                      {[
                        ["Print orders", fmt(p.orders)],
                        ["Pages & copies", fmt(p.pages)],
                        ["Creative projects", fmt(p.projects)],
                        ["Custom offers", fmt(p.offers)],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs text-neutral-500">{label}</dt>
                          <dd className="font-display text-2xl font-bold">{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-5 border-t pt-3 text-xs text-neutral-500">
                      Only you can see this: recorded paid spend KES {fmt(p.spentKes)}
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-bold uppercase tracking-[.2em] opacity-70">
                      {current.eyebrow}
                    </p>
                    <h1 className="mt-4 font-display text-4xl font-bold leading-tight tracking-tight">
                      {current.title}
                    </h1>
                    {current.value && (
                      <p className="mt-4 break-words font-display text-8xl font-bold tracking-tighter">
                        {current.value}
                      </p>
                    )}
                    <p className="mt-4 text-lg">{current.note}</p>
                  </>
                )}
              </motion.div>
              <div className="relative flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  disabled={index === 0}
                  aria-label="Previous"
                  className="rounded-full border border-current p-3 disabled:opacity-30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                {last && (
                  <button
                    type="button"
                    onClick={() => setIndex(0)}
                    className="text-sm font-bold underline underline-offset-4"
                  >
                    Replay
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={last}
                  aria-label="Next"
                  className="rounded-full border border-current p-3 disabled:opacity-30"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </section>
            {last && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={share}
                  className="flex items-center justify-center gap-2 rounded-full bg-[#65cbd0] px-4 py-3 text-sm font-bold text-[#071011]"
                >
                  <Share2 className="h-4 w-4" /> Share
                </button>
                <button
                  type="button"
                  onClick={() => downloadCard(p, year)}
                  className="flex items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-3 text-sm font-bold"
                >
                  <Download className="h-4 w-4" /> Save card
                </button>
              </div>
            )}
          </div>
        )}
        <footer className="text-center text-xs text-white/35">
          Personal data is shown only to the verified account owner. Business analytics are
          restricted to authorised administrators. Figures use available records dated within {year}{" "}
          and update as new activity is recorded.
        </footer>
      </div>
    </main>
  );
}
