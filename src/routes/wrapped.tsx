import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMucheraWrapped } from "@/lib/wrapped.functions";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";
import { wrappedPeriod, wrappedSeason, nairobiYear } from "@/lib/wrapped-year";
import { Logo } from "@/components/site/Logo";
import { WrappedStories, type StorySlide, type WrappedTheme } from "@/components/site/WrappedStories";

export const Route = createFileRoute("/wrapped")({
  staticData: { sitemap: "exclude-subtree" },
  loader: async () => {
    if (wrappedSeason() === null) return { available: false as const, year: nairobiYear() };
    const { data } = await supabase.auth.getUser();
    if (!data.user) return { guestAccessRequired: true as const, year: wrappedPeriod().year };
    if (!isVerifiedSupabaseUser(data.user)) {
      return { verificationRequired: true as const, email: data.user?.email ?? null, year: wrappedPeriod().year };
    }
    return getMucheraWrapped({ data: {} });
  },
  head: () => ({ meta: [{ title: "Muchera Wrapped | Muchera Origin" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: MucheraWrappedPage,
});

type WrappedPersonal = {
  name: string;
  orders: number;
  pieces: number;
  topProduct: string;
  favouriteMonth: string | null;
  persona: string;
  personaLine: string;
  activities: number;
  projects: number;
  fundedProjects: number;
  offers: number;
  pages: number;
  spentKes: number;
  monthly: Array<[string, number]>;
  busiestDay: string | null;
  orderingVibe: string;
  firstActivityAt: string | null;
  latestActivityAt: string | null;
  activeDays: number;
  topThree: Array<{ name: string; count: number }>;
};

function MucheraWrappedPage() {
  const data = Route.useLoaderData() as any;
  if (data.available === false) return <main className="grid min-h-[70svh] place-items-center bg-[#09090b] px-5 text-center text-white"><section className="max-w-md"><p className="text-xs font-bold tracking-[.22em] text-violet-300">MUCHERA ORIGIN · ANNUAL RECAP</p><h1 className="mt-4 text-3xl font-black">Your story returns on 1 December.</h1><p className="mt-3 text-sm leading-6 text-white/70">Wrapped is a once-a-year event, open from 1 December to 31 January. Check back when the next story drops.</p><a href="/" className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold text-black">Back to Muchera Origin</a></section></main>;
  if (data.guestAccessRequired) return <MucheraGuestAccess year={data.year} />;
  if (data.verificationRequired) return <WrappedVerificationPrompt email={data.email} year={data.year} />;
  return <MucheraWrappedStories data={data} />;
}


function MucheraGuestAccess({ year }: { year: number }) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true); setMessage(""); setError("");
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/wrapped`, shouldCreateUser: true },
    });
    if (authError) setError("We couldn't send your secure access link. Please check the email and try again.");
    else setMessage("Check your inbox. Open the secure link in this email and your Wrapped will load automatically.");
    setSending(false);
  };
  return <main className="grid min-h-[75svh] place-items-center bg-[#09090b] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.24em] text-violet-300">MUCHERA WRAPPED · {year}</div><h1 className="mt-5 text-3xl font-black md:text-4xl">Your year, made tangible.</h1><p className="mt-4 text-sm leading-6 text-white/70">Enter the email you used for your Muchera orders or projects. We'll send one secure link — no password or sign-up form needed.</p><form onSubmit={submit} className="mt-6 space-y-3"><label htmlFor="muchera-wrapped-email" className="sr-only">Email address used for Muchera</label><input id="muchera-wrapped-email" type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-violet-300"/><button type="submit" disabled={sending || !email.trim()} className="w-full rounded-full bg-white px-5 py-3 text-sm font-bold text-black disabled:opacity-50">{sending ? "Sending secure link…" : "Continue"}</button></form>{message && <p role="status" className="mt-4 text-sm text-violet-200">{message}</p>}{error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}<p className="mt-5 text-xs leading-5 text-white/45">Only activity linked to this verified email can appear. Your Wrapped stays private; business-wide figures remain owner-only.</p></section></main>;
}

function WrappedVerificationPrompt({ email, year }: { email: string | null; year: number }) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const resend = async () => {
    if (!email || sending) return;
    setSending(true);
    setMessage("");
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setMessage(error ? error.message : "Verification email sent. Open the latest message from your inbox and follow its confirmation link, then return here.");
    setSending(false);
  };
  return <main className="grid min-h-[75svh] place-items-center bg-[#09090b] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.24em] text-violet-300">MUCHERA WRAPPED · {year}</div><h1 className="mt-5 text-3xl font-black md:text-4xl">One quick verification first.</h1><p className="mt-4 text-sm leading-6 text-white/70">Your personal recap is linked to your customer account. Confirm the email address on that account so we can show your own activity privately.</p>{email && <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">{email}</p>}{email && <button type="button" onClick={resend} disabled={sending} className="mt-5 w-full rounded-full bg-white px-5 py-3 text-sm font-bold text-black disabled:opacity-50">{sending ? "Sending…" : "Resend verification email"}</button>}{!email && <p className="mt-5 text-sm text-amber-200">This account has no email address available for verification. Sign in with the customer account that has your verified email.</p>}{message && <p role="status" className="mt-4 text-sm text-violet-200">{message}</p>}<a href="/auth" className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4">Return to sign in</a></section></main>;
}

const editionThemes: Record<number, Omit<WrappedTheme, "brand" | "font"> & { edition: string }> = {
  2026: { edition: "The Origin Edition", deep: "#141218", pale: "#fff0a8", accent: "#e5196f", pop: "#00a7d8", sun: "#ffd21f" },
  2027: { edition: "The After Hours Edition", deep: "#100d1c", pale: "#eee7ff", accent: "#8b5cf6", pop: "#f59e0b", sun: "#c4b5fd" },
  2028: { edition: "The New Canvas Edition", deep: "#101b24", pale: "#e7f4f2", accent: "#0f766e", pop: "#f97316", sun: "#a7f3d0" },
};
function themeForYear(year: number): WrappedTheme {
  const hue = (year * 53 + 21) % 360;
  const edition = editionThemes[year] ?? { edition: `The ${year} Colour Study`, deep: `hsl(${hue} 34% 10%)`, pale: `hsl(${hue} 42% 94%)`, accent: `hsl(${hue} 76% 54%)`, pop: `hsl(${(hue + 37) % 360} 78% 57%)`, sun: `hsl(${(hue + 67) % 360} 92% 72%)` };
  return { brand: "Muchera Origin", font: '"Space Grotesk", "Avenir Next", Arial, sans-serif', ...edition };
}

const count = (value: number) => value.toLocaleString("en-KE");

const sayings: Record<string, string> = {
  "The Brand Builder": "Your brand iko rada. People notice.",
  "The Creative Regular": "Basically family. We know you by name.",
  "The Idea Starter": "Big idea energy — just getting started.",
  "The Next Big Thing": "Still early days, but the vision is big.",
};

function dateLabel(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(new Date(value)) : "Not yet";
}

function slidesFor(p: WrappedPersonal, year: number): StorySlide[] {
  const name = p.name || "Creator";
  const month = p.favouriteMonth ?? "Still to come";
  const topThree = p.topThree?.length ? p.topThree : [{ name: p.topProduct || "Your next big idea", count: 0 }];
  const first = p.firstActivityAt;
  const latest = p.latestActivityAt;
  const spanDays = first && latest ? Math.max(1, Math.ceil((Date.parse(latest) - Date.parse(first)) / 86400000) + 1) : 0;
  return [
    { kind: "intro", kicker: `Niaje ${name},`, title: "Your year, made tangible.", note: `Your ${year} with Muchera Origin — made of ideas, ink and ambition.` },
    {
      kind: "stat", kicker: "You stayed ready", title: "Ideas don't make themselves.", object: "ticket", sticker: "Your year",
      label: "Total activities", value: count(p.activities), sub: `Across ${year}`,
      rows: [["Print orders", count(p.orders)], ["Creative projects", count(p.projects)], ["Custom offers", count(p.offers)]],
      tip: "Asante for trusting Muchera with the work that matters.",
    },
    {
      kind: "stat", kicker: "The timeline", title: "From your first move to your latest.", object: "ticket", sticker: "Timeline",
      label: "Your Muchera year", value: `${spanDays} days`, sub: `${count(p.activeDays)} active days`,
      rows: [["First activity", dateLabel(first)], ["Latest activity", dateLabel(latest)]],
      tip: "Some ideas take a day. Great things take showing up.",
    },
    {
      kind: "stat", kicker: "Print life", title: "You made ideas tangible.", object: "stack", sticker: "Fresh",
      label: "Pieces made", value: count(p.pieces), sub: "Prints, copies and creative work",
      rows: [["Pages and copies", count(p.pages)], ["Approx. stack height", `${Math.round(p.pages / 100)} cm`], ["Creative projects", count(p.projects)]],
      tip: "From screen to paper — your ideas got real.",
    },
    {
      kind: "stat", kicker: "Your top three", title: "The things you kept coming back to.", object: "ticket", sticker: "Top 3",
      label: "Most requested", value: topThree[0]?.name ?? "Still discovering", sub: "Ranked by recorded item quantities",
      rows: topThree.map((item, index) => [`#${index + 1} ${item.name}`, count(item.count)]),
      tip: "Your taste has a pattern. These were the repeat favourites.",
    },
    {
      kind: "stat", kicker: "Your creative clock", title: "You had a time for getting things done.", object: "ticket", sticker: "Nairobi time",
      label: "Your ordering vibe", value: p.orderingVibe, sub: "Based on the time your activity was recorded",
      rows: [["Busiest day", p.busiestDay ?? "Still to discover"], ["Active days", count(p.activeDays)]],
      tip: p.orderingVibe === "Early Bird" ? "You got the ideas moving before the day got busy." : p.orderingVibe === "Night-Owl Creator" ? "Late ideas, serious execution." : "Midday momentum. You made the hours count.",
    },
    {
      kind: "monthly", kicker: "A year in motion", title: "Twelve months. Your own rhythm.", months: p.monthly,
      busiestMonth: month, tip: "Every month had its own chapter.",
    },
    {
      kind: "stat", kicker: "Your top pick", title: "You know what you came for.", object: "stamp", sticker: "Noma",
      label: "Your number one", value: p.topProduct, sub: "Your most requested product or service",
      rows: [["Busiest month", month], ["Total pieces", count(p.pieces)]],
      tip: p.favouriteMonth ? `${p.favouriteMonth} was your busiest month. Noma!` : "Your big month is still coming.",
    },
    {
      kind: "persona", name: p.persona, saying: sayings[p.persona] ?? p.personaLine,
      facts: [[count(p.orders), p.orders === 1 ? "order" : "orders"], [count(p.pieces), "pieces"], [p.favouriteMonth?.slice(0, 3) ?? "-", "top month"]],
    },
    {
      kind: "summary", title: `That's your ${year}, ${name}`, pill: p.persona,
      tiles: [["Activities", count(p.activities)], ["Pieces", count(p.pieces)], ["Top pick", p.topProduct], ["Busiest month", month]],
    },
  ];
}

function MucheraWrappedStories({ data }: { data: any }) {
  const personal = data.personal as WrappedPersonal;
  const year = data.year as number;
  const [businessView, setBusinessView] = useState(false);
  const business = data.business;
  const shareLine = personal.pages >= 100 ? `Your print stack would stand about ${Math.max(1, Math.round(personal.pages / 500 * 5))} cm tall.` : personal.personaLine;

  if (businessView && business) {
    return <main className="min-h-[calc(100svh-8rem)] bg-[#08070a] px-4 py-8 text-white md:px-8"><div className="mx-auto max-w-6xl"><header className="mb-7 flex flex-wrap items-center justify-between gap-3"><button onClick={() => setBusinessView(false)} className="inline-flex items-center gap-2 text-sm text-white/70"><ArrowLeft className="h-4 w-4"/> My personal Wrapped</button><p className="text-xs font-bold tracking-[.2em] text-white/55">MUCHERA ORIGIN · PRIVATE BUSINESS RECAP</p></header><div className="grid gap-5 md:grid-cols-[.8fr_1.2fr]"><section className="rounded-3xl bg-gradient-to-br from-[#e5196f] via-[#9f155c] to-[#141218] p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-[#ffd21f]"/><p className="text-xs font-bold tracking-[.2em] text-white/70">{year} BUSINESS RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">A year of ideas made real.</h1><p className="mt-4 text-white/75">Business-wide figures from recorded Muchera activity.</p></section><div className="grid grid-cols-2 gap-3">{[["All activities",business.activities],["Print orders",business.orders],["Creative projects",business.projects],["Funded creative projects",business.fundedProjects],["Custom offers",business.offers],["Walk-in quick sales",business.quickSales],["Pages & copies",business.pages.toLocaleString("en-KE")],["Collected (KES)",business.collectedKes.toLocaleString("en-KE")]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}</div><div className="rounded-3xl border border-white/10 bg-white/[.06] p-5 md:col-span-2"><p className="mb-4 text-sm text-white/60">Monthly activity</p><div className="flex h-40 items-end gap-2">{business.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-[#e5196f] to-[#ffd21f]" style={{height:`${Math.max(8,count/Math.max(1,...business.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-[#ffd21f]">Busiest month: {business.busiestMonth ?? "No activity recorded"}</p>{business.dataNote && <p className="mt-2 text-xs text-amber-200">{business.dataNote}</p>}<p className="mt-2 text-xs text-white/45">{business.collectionNote}</p></div></div></div></main>;
  }

  return (
    <WrappedStories
      year={year}
      slides={slidesFor(personal, year)}
      theme={themeForYear(year)}
      logo={<Logo />}
      shareText={`My Muchera Wrapped ${year}: I am ${personal.persona}. ${personal.personaLine} #MucheraWrapped`}
      shareLine={shareLine}
      fileName={`muchera-wrapped-${year}.png`}
      ownerButton={
        data.isAdmin ? (
          <button type="button" onClick={() => setBusinessView(true)} className="h-9 rounded-full bg-white px-3 text-xs font-extrabold text-neutral-900">
            Owner view
          </button>
        ) : undefined
      }
    />
  );
}
