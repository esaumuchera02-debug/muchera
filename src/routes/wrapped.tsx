import { useMemo, useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Download, Share2, Sparkles, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMucheraWrapped2026 } from "@/lib/wrapped.functions";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";

export const Route = createFileRoute("/wrapped")({
  staticData: { sitemap: "exclude-subtree" },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: async () => {
    const { data } = await supabase.auth.getUser();
    if (!isVerifiedSupabaseUser(data.user)) {
      return { verificationRequired: true as const, email: data.user?.email ?? null };
    }
    return getMucheraWrapped2026({ data: {} });
  },
  head: () => ({ meta: [{ title: "Muchera Wrapped 2026 | Muchera Origin" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: MucheraWrappedPage,
});

function downloadCard(brand: string, orders: number, pages: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#171717"/><stop offset=".58" stop-color="#32145e"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><rect width="1080" height="1350" rx="64" fill="url(#g)"/><circle cx="900" cy="220" r="230" fill="#f59e0b" opacity=".16"/><circle cx="170" cy="1120" r="270" fill="#a78bfa" opacity=".16"/><g fill="#fff" font-family="Arial,sans-serif"><text x="88" y="160" font-size="42" font-weight="700" letter-spacing="8">2026 RECAP</text><text x="88" y="350" font-size="100" font-weight="800">${brand}</text><text x="88" y="470" font-size="54">YOUR YEAR AT MUCHERA.</text><text x="88" y="720" font-size="170" font-weight="800">${orders.toLocaleString("en-KE")}</text><text x="96" y="790" font-size="42" >ACTIVITIES</text><text x="88" y="1010" font-size="150" font-weight="800">${pages.toLocaleString("en-KE")}</text><text x="96" y="1080" font-size="42">PAGES &amp; COPIES</text><text x="88" y="1240" font-size="34" opacity=".85">#MucheraWrapped2026 · muchera.co.ke</text></g></svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "muchera-wrapped-2026.svg"; anchor.click(); URL.revokeObjectURL(url);
}

function MucheraWrappedPage() {
  const data = Route.useLoaderData() as any;
  if (data.verificationRequired) return <WrappedVerificationPrompt email={data.email} />;
  return <MucheraWrappedStories data={data} />;
}

function WrappedVerificationPrompt({ email }: { email: string | null }) {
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
  return <main className="grid min-h-[75svh] place-items-center bg-[#09090b] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.24em] text-violet-300">MUCHERA WRAPPED · 2026</div><h1 className="mt-5 text-3xl font-black md:text-4xl">One quick verification first.</h1><p className="mt-4 text-sm leading-6 text-white/70">Your personal recap is linked to your customer account. Confirm the email address on that account so we can show your own activity privately.</p>{email && <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">{email}</p>}{email && <button type="button" onClick={resend} disabled={sending} className="mt-5 w-full rounded-full bg-white px-5 py-3 text-sm font-bold text-black disabled:opacity-50">{sending ? "Sending…" : "Resend verification email"}</button>}{!email && <p className="mt-5 text-sm text-amber-200">This account has no email address available for verification. Sign in with the customer account that has your verified email.</p>}{message && <p role="status" className="mt-4 text-sm text-violet-200">{message}</p>}<a href="/auth" className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4">Return to sign in</a></section></main>;
}

function MucheraWrappedStories({ data }: { data: any }) {
  const [index, setIndex] = useState(0);
  const [businessView, setBusinessView] = useState(false);
  const reduceMotion = useReducedMotion();
  const p = data.personal;
  const stories = useMemo(() => [
    { eyebrow: "YOUR 2026, IN REVIEW", title: "You made this year count.", value: p.activities.toLocaleString("en-KE"), label: "orders, projects and offers recorded", note: p.orders ? "Every project started with an idea." : "Your next project can start here.", accent: "from-violet-600 to-fuchsia-500" },
    { eyebrow: "THE BIG NUMBER", title: "Look at all those pages.", value: p.pages.toLocaleString("en-KE"), label: "pages and copies counted", note: "Calculated from the print specifications attached to your orders.", accent: "from-amber-500 to-orange-600" },
    { eyebrow: "CREATIVE MOMENTUM", title: `${p.projects} creative projects. ${p.offers} custom offers.`, value: (p.projects + p.offers).toLocaleString("en-KE"), label: "creative projects and custom offers", note: "Your design, motion and bespoke work alongside your print orders.", accent: "from-cyan-500 to-blue-600" },
    { eyebrow: "YOUR RHYTHM", title: p.favouriteMonth ? `${p.favouriteMonth} was your month.` : "Your story is just beginning.", value: p.favouriteMonth ?? "2026", label: "your busiest month", note: "Based on your recorded orders, projects and offers.", accent: "from-amber-500 to-orange-600" },
    { eyebrow: "THANK YOU", title: "Ideas become real here.", value: "MUCHERA", label: "origin of your next big idea", note: "Thank you for choosing Muchera Origin in 2026.", accent: "from-violet-700 to-purple-500" },
  ], [p]);
  const business = data.business;
  const current = stories[index]!;
  const share = async () => {
    const text = `My Muchera Wrapped 2026: ${p.activities} activities and ${p.pages.toLocaleString("en-KE")} pages/copies. #MucheraWrapped2026`;
    if (navigator.share) await navigator.share({ title: "My Muchera Wrapped 2026", text, url: window.location.href });
    else if (navigator.clipboard) await navigator.clipboard.writeText(text + " " + window.location.href);
  };
  return <main className="min-h-[calc(100svh-5rem)] bg-[#09090b] px-4 py-8 text-white md:px-8">
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <a href="/" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4"/> Muchera Origin</a>
        <div className="text-xs font-semibold tracking-[.24em] text-violet-300">MUCHERA WRAPPED · 2026</div>
        {data.isAdmin && <button onClick={() => setBusinessView(v => !v)} className="rounded-full border border-white/20 px-4 py-2 text-sm">{businessView ? "My personal recap" : "Business owner recap"}</button>}
      </header>
      {businessView && business ? <section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]">
        <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-purple-800 to-zinc-950 p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-amber-300"/><p className="text-sm font-bold tracking-[.2em] text-violet-200">PRIVATE OWNER RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">Your year, built page by page.</h1><p className="mt-4 text-white/70">Business-wide figures from recorded Muchera print orders in 2026.</p></div>
        <div className="grid grid-cols-2 gap-3">
          {[["All activities",business.activities],["Print orders",business.orders],["Creative projects",business.projects],["Funded creative projects",business.fundedProjects],["Custom offers",business.offers],["Walk-in quick sales",business.quickSales],["Pages & copies",business.pages.toLocaleString("en-KE")],["Collected (KES)",business.collectedKes.toLocaleString("en-KE")]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}
          <div className="col-span-2 rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="mb-4 text-sm text-white/60">Monthly order activity</p><div className="flex h-40 items-end gap-2">{business.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-violet-700 to-fuchsia-400" style={{height:`${Math.max(8,count/Math.max(1,...business.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-violet-200">Busiest month: {business.busiestMonth ?? "No orders recorded"}</p>{business.dataNote && <p className="mt-2 text-xs text-amber-200">{business.dataNote}</p>}<p className="mt-2 text-xs text-white/45">{business.collectionNote}</p></div>
        </div>
      </section> : <>
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <section className="relative flex min-h-[590px] flex-col justify-between overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#261044] via-[#171020] to-[#09090b] p-7 shadow-2xl md:min-h-[680px] md:p-12">
            <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-violet-500/25 blur-3xl"/><div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl"/>
            <div className="relative flex items-center justify-between gap-3"><div className="flex gap-1.5">{stories.map((s,i)=><span key={s.eyebrow} className="h-1.5 flex-1 rounded-full bg-white/15"><span className={`block h-full rounded-full ${i<=index ? "bg-white" : "bg-transparent"}`}/></span>)}</div><span className="ml-3 text-xs text-white/50">{index+1}/{stories.length}</span></div>
            <AnimatePresence mode="wait"><motion.div key={index} initial={reduceMotion ? false : {opacity:0,y:24}} animate={{opacity:1,y:0}} {...(!reduceMotion ? { exit: { opacity: 0, y: -18 } } : {})} transition={{duration:.35}} className="relative py-12">
              <p className="text-xs font-bold tracking-[.24em] text-violet-200">{current.eyebrow}</p><h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.02] tracking-tight md:text-6xl">{current.title}</h1>
              <div className={`mt-12 inline-block bg-gradient-to-r ${current.accent} bg-clip-text text-7xl font-black tracking-tight text-transparent md:text-9xl`}>{current.value}</div>
              <p className="mt-3 text-lg font-semibold text-white/90">{current.label}</p><p className="mt-4 max-w-xl text-sm leading-6 text-white/55">{current.note}</p>
            </motion.div></AnimatePresence>
            <div className="relative flex items-center justify-between gap-3"><button onClick={()=>setIndex(i=>Math.max(0,i-1))} disabled={index===0} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm disabled:opacity-30"><ArrowLeft className="h-4 w-4"/> Back</button><button onClick={()=>setIndex(i=>Math.min(stories.length-1,i+1))} disabled={index===stories.length-1} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-black disabled:opacity-30">Next <ArrowRight className="h-4 w-4"/></button></div>
          </section>
          <aside className="flex flex-col gap-3">
            <div className="rounded-3xl border border-white/10 bg-white/[.05] p-6"><Sparkles className="h-6 w-6 text-amber-300"/><h2 className="mt-4 text-xl font-bold">Your year at a glance</h2><div className="mt-5 space-y-4">{[["All activities",p.activities],["Print orders",p.orders],["Creative projects",p.projects],["Funded creative projects",p.fundedProjects],["Custom offers",p.offers],["Pages & copies",p.pages.toLocaleString("en-KE")],["Recorded paid spend",`KES ${p.spentKes.toLocaleString("en-KE")}`],["Busiest month",p.favouriteMonth ?? "—"]].map(([label,value])=><div key={String(label)} className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 text-sm"><span className="text-white/55">{label}</span><strong>{value}</strong></div>)}</div></div>
            <div className="rounded-3xl border border-white/10 bg-white/[.05] p-6"><h2 className="font-bold">Share your recap</h2><p className="mt-2 text-sm text-white/55">Your share card includes only your order count and page total. Your spending stays private.</p><button onClick={share} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-black"><Share2 className="h-4 w-4"/> Share recap</button><button onClick={()=>downloadCard("MUCHERA",p.activities,p.pages)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3 text-sm"><Download className="h-4 w-4"/> Download share card</button></div>
          </aside>
        </div>
        {p.activities===0 && <p className="text-center text-sm text-white/50">No eligible Muchera orders, creative projects or custom offers were recorded under this verified account during 2026.</p>}
      </>}
      <footer className="text-center text-xs text-white/35">Personal data is shown only to the verified account owner. Business analytics are restricted to authorised administrators. Figures use available records dated within 2026 and update as new activity is recorded.</footer>
    </div>
  </main>;
}
