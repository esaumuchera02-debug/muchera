import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Download, Share2, Sparkles, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMucheraWrapped } from "@/lib/wrapped.functions";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";
import { wrappedPeriod } from "@/lib/wrapped-year";
import mucheraLogo from "@/assets/muchera-logo.png.asset.json";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/wrapped")({
  staticData: { sitemap: "exclude-subtree" },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: async () => {
    const { data } = await supabase.auth.getUser();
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
};

async function downloadCard(personal: WrappedPersonal, year: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const ink = "#141218";
  const paper = "#f6f1e7";
  const cyan = "#00a7d8";
  const magenta = "#e5196f";
  const yellow = "#ffd21f";
  ctx.fillStyle = magenta;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink;
  ctx.fillRect(100, 230, 920, 1500);
  ctx.fillStyle = paper;
  ctx.fillRect(70, 200, 920, 1500);
  [cyan, magenta, yellow, ink].forEach((colour, index) => {
    ctx.fillStyle = colour;
    ctx.fillRect(130 + index * 200, 260, 200, 30);
  });
  const write = (value: string | number, x: number, y: number, size: number, colour = ink, maxWidth = 800) => {
    ctx.fillStyle = colour;
    ctx.font = `900 ${size}px "Avenir Next", Montserrat, Arial, sans-serif`;
    ctx.fillText(String(value), x, y, maxWidth);
  };
  const brandLogo = new Image();
  brandLogo.src = mucheraLogo.url;
  try {
    await brandLogo.decode();
    ctx.drawImage(brandLogo, 130, 72, 190, 110);
  } catch {
    write("MUCHERA ORIGIN", 130, 160, 34, ink, 500);
  }
  write(`MUCHERA WRAPPED ${year}`, 130, 390, 38);
  write(personal.name || "Creator", 130, 520, 88, ink, 800);
  write(personal.persona, 130, 610, 48, magenta, 800);
  write("ORDERS", 130, 760, 30, "#77727c");
  write(personal.orders.toLocaleString("en-KE"), 130, 850, 78);
  write("PIECES PRINTED", 560, 760, 30, "#77727c");
  write(personal.pieces.toLocaleString("en-KE"), 560, 850, 78);
  write("TOP PICK", 130, 1010, 30, "#77727c");
  write(personal.topProduct, 130, 1090, 46, ink, 790);
  write("BUSIEST MONTH", 130, 1270, 30, "#77727c");
  write(personal.favouriteMonth ?? "Your next chapter", 130, 1350, 54, ink, 790);
  write("muchera.co.ke", 130, 1580, 42);
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `muchera-wrapped-${year}.png`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

function MucheraWrappedPage() {
  const data = Route.useLoaderData() as any;
  if (data.verificationRequired) return <WrappedVerificationPrompt email={data.email} year={data.year} />;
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
    setMessage(error ? error.message : "Verification email sent. Open the latest message from your inbox and follow its confirmation link, then return here.");
    setSending(false);
  };
  return <main className="grid min-h-[75svh] place-items-center bg-[#09090b] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.24em] text-violet-300">MUCHERA WRAPPED · {year}</div><h1 className="mt-5 text-3xl font-black md:text-4xl">Hold up, one quick verification.</h1><p className="mt-4 text-sm leading-6 text-white/70">Your personal recap is linked to your customer account. Confirm your account email kwanza, then we can show your personal recap privately.</p>{email && <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">{email}</p>}{email && <button type="button" onClick={resend} disabled={sending} className="mt-5 w-full rounded-full bg-white px-5 py-3 text-sm font-bold text-black disabled:opacity-50">{sending ? "Sending…" : "Resend verification email"}</button>}{!email && <p className="mt-5 text-sm text-amber-200">This account has no email address available for verification. Sign in with the customer account that has your verified email.</p>}{message && <p role="status" className="mt-4 text-sm text-violet-200">{message}</p>}<a href="/auth" className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4">Return to sign in</a></section></main>;
}

function MucheraWrappedStories({ data }: { data: any }) {
  const personal = data.personal as WrappedPersonal;
  const year = data.year as number;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [businessView, setBusinessView] = useState(false);
  const pointerDownAt = useRef(0);
  const reduceMotion = useReducedMotion();
  const appRef = useRef<HTMLElement>(null);
  const stories = [
    { key: "welcome", background: "#141218", foreground: "#f6f1e7", a: "#00a7d8", b: "#e5196f" },
    { key: "orders", background: "#ffd21f", foreground: "#141218", a: "#e5196f", b: "#00a7d8" },
    { key: "pieces", background: "#e5196f", foreground: "#ffffff", a: "#ffd21f", b: "#00a7d8" },
    { key: "favourites", background: "#00a7d8", foreground: "#141218", a: "#ffd21f", b: "#e5196f" },
    { key: "persona", background: "#f6f1e7", foreground: "#141218", a: "#00a7d8", b: "#ffd21f" },
    { key: "card", background: "#e5196f", foreground: "#141218", a: "#ffd21f", b: "#00a7d8" },
  ];
  const last = stories.length - 1;
  const business = data.business;

  useEffect(() => {
    if (reduceMotion || paused || index === last || businessView) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const next = Math.min(100, ((Date.now() - started) / 5000) * 100);
      setProgress(next);
      if (next >= 100) {
        window.clearInterval(timer);
        setIndex(current => Math.min(last, current + 1));
        setProgress(0);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [index, paused, reduceMotion, last, businessView]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") { setIndex(current => Math.min(last, current + 1)); setProgress(0); }
      if (event.key === "ArrowLeft") { setIndex(current => Math.max(0, current - 1)); setProgress(0); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [last]);

  const current = stories[index]!;
  const goTo = (next: number) => {
    setIndex(Math.max(0, Math.min(last, next)));
    setProgress(0);
  };
  const shareWrapped = async () => {
    const message = `My Muchera Wrapped is giving ${personal.persona}. ${personal.orders} orders, ${personal.pieces} pieces. Si mchezo! #MucheraWrapped`;
    try {
      if (navigator.share) await navigator.share({ title: "My Muchera Wrapped", text: message, url: window.location.href });
      else await navigator.clipboard.writeText(`${message} ${window.location.href}`);
    } catch { /* The visitor closed the share sheet. */ }
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (!pointerDownAt.current) return;
    const heldFor = Date.now() - pointerDownAt.current;
    pointerDownAt.current = 0;
    setPaused(false);
    if (heldFor > 300 || (event.target as HTMLElement).closest("button")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    goTo(event.clientX - bounds.left < bounds.width * 0.3 ? index - 1 : index + 1);
  };

  if (businessView && business) {
    return <main className="min-h-[calc(100svh-8rem)] bg-[#08070a] px-4 py-8 text-white md:px-8"><div className="mx-auto max-w-6xl"><header className="mb-7 flex flex-wrap items-center justify-between gap-3"><button onClick={() => setBusinessView(false)} className="inline-flex items-center gap-2 text-sm text-white/70"><ArrowLeft className="h-4 w-4"/> My personal Wrapped</button><p className="text-xs font-bold tracking-[.2em] text-white/55">MUCHERA ORIGIN · PRIVATE BUSINESS RECAP</p></header><div className="grid gap-5 md:grid-cols-[.8fr_1.2fr]"><section className="rounded-3xl bg-gradient-to-br from-[#e5196f] via-[#9f155c] to-[#141218] p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-[#ffd21f]"/><p className="text-xs font-bold tracking-[.2em] text-white/70">{year} BUSINESS RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">A year of ideas made real.</h1><p className="mt-4 text-white/75">Business-wide figures from recorded Muchera activity.</p></section><div className="grid grid-cols-2 gap-3">{[["All activities",business.activities],["Print orders",business.orders],["Creative projects",business.projects],["Funded creative projects",business.fundedProjects],["Custom offers",business.offers],["Walk-in quick sales",business.quickSales],["Pages & copies",business.pages.toLocaleString("en-KE")],["Collected (KES)",business.collectedKes.toLocaleString("en-KE")]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}</div><div className="rounded-3xl border border-white/10 bg-white/[.06] p-5 md:col-span-2"><p className="mb-4 text-sm text-white/60">Monthly activity</p><div className="flex h-40 items-end gap-2">{business.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-[#e5196f] to-[#ffd21f]" style={{height:`${Math.max(8,count/Math.max(1,...business.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-[#ffd21f]">Busiest month: {business.busiestMonth ?? "No activity recorded"}</p>{business.dataNote && <p className="mt-2 text-xs text-amber-200">{business.dataNote}</p>}<p className="mt-2 text-xs text-white/45">{business.collectionNote}</p></div></div></div></main>;
  }

  return <main className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-[#08070a] px-0 py-0 sm:px-4 sm:py-6">
    <section ref={appRef} aria-label="Muchera Wrapped story" aria-live="polite" className="relative h-[100svh] min-h-[620px] w-full max-w-[460px] touch-pan-y overflow-hidden bg-[#141218] shadow-2xl sm:h-[min(88svh,820px)] sm:rounded-[2rem] sm:ring-1 sm:ring-white/10" onPointerDown={event => { if ((event.target as HTMLElement).closest("button")) return; pointerDownAt.current = Date.now(); setPaused(true); }} onPointerUp={onPointerUp} onPointerCancel={() => { pointerDownAt.current = 0; setPaused(false); }}>
      <div className="absolute inset-x-5 top-4 z-40 flex gap-1.5" aria-label={`Story ${index + 1} of ${stories.length}`}>{stories.map((story, storyIndex) => <div key={story.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full transition-[width] duration-75" style={{width:storyIndex<index?"100%":storyIndex===index?`${progress}%`:"0%",background:current.b}}/></div>)}</div>
      
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-24 h-80 w-80 rounded-full blur-[1px]" style={{background:`radial-gradient(circle, ${current.a}88 0%, ${current.a}00 70%)`}}/><div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full" style={{background:`radial-gradient(circle, ${current.b}66 0%, ${current.b}00 68%)`}}/><div aria-hidden="true" className="pointer-events-none absolute right-7 top-28 h-20 w-20 rotate-12 rounded-[1.8rem] border-2 border-current/15"/>
      <AnimatePresence mode="wait"><motion.div key={current.key} initial={reduceMotion?false:{opacity:0,y:26}} animate={{opacity:1,y:0}} {...(reduceMotion ? {} : { exit: { opacity: 0, y: -18 } })} transition={{duration:reduceMotion?0:.45,ease:[.2,.8,.2,1]}} className="absolute inset-0 flex flex-col justify-center overflow-hidden px-7 pb-28 pt-16" style={{background:current.background,color:current.foreground}}>
        <Logo className="absolute left-7 top-8 z-30 rounded-xl bg-[#f6f1e7] px-3 py-1.5 shadow-lg" /><span className="absolute right-7 top-10 z-30 rounded-full border border-current/20 px-3 py-1 text-[10px] font-black uppercase tracking-[.18em]">2026 / YOU</span>
        {index===0 && <><div className="relative mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-current/25 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[.16em]"><Sparkles className="h-3.5 w-3.5"/> Si mchezo. Look what you made.</div><h1 className="relative max-w-[11ch] text-[clamp(2.8rem,11vw,4.2rem)] font-black leading-[.98] tracking-[-.055em]">Aki {personal.name || "Creator"}, you really did that.</h1><p className="relative mt-5 max-w-[27ch] text-lg font-medium leading-relaxed opacity-80">Big ideas, fresh prints na wins za ukweli. Hii ndio your Muchera year.</p><div className="relative mt-8 flex items-center gap-3 text-xs font-bold uppercase tracking-[.16em] opacity-65"><span className="h-px w-8 bg-current"/>Tap tu. Story inaanza.</div></>}
        {index===1 && <><p className="relative mb-3 text-xs font-black uppercase tracking-[.2em] opacity-65">You were outside, for real</p><h2 className="relative text-4xl font-black leading-tight">You placed</h2><div className="relative my-2 break-words text-[clamp(6rem,27vw,8rem)] font-black leading-[.88] tracking-[-.075em]">{personal.orders.toLocaleString("en-KE")}</div><h2 className="relative text-4xl font-black leading-tight">orders. Ulikuwa active!</h2><p className="relative mt-4 max-w-[25ch] text-base font-medium opacity-75">Every order had a mission. Na tulikuwa kwa ground with you.</p></>}
        {index===2 && <><p className="relative mb-3 text-xs font-black uppercase tracking-[.2em] opacity-70">Wueh. Paper ilikuwa busy</p><h2 className="relative text-4xl font-black leading-tight">And made</h2><div className="relative my-2 break-words text-[clamp(5.5rem,24vw,7.5rem)] font-black leading-[.88] tracking-[-.075em]">{personal.pieces.toLocaleString("en-KE")}</div><h2 className="relative text-4xl font-black leading-tight">pieces. Uliamua kazi ni kazi.</h2><p className="relative mt-4 max-w-[27ch] text-base font-medium leading-relaxed opacity-80">Pages, copies na ideas zikakuwa real. Si mchezo.</p></>}
        {index===3 && <><h2 className="relative text-4xl font-black leading-tight">Your number one ilikuwa</h2><div className="relative my-4 break-words text-[clamp(2.6rem,12vw,3.8rem)] font-black leading-[1.02] tracking-tight">{personal.topProduct}</div><p className="relative mt-3 text-lg leading-relaxed">Your busiest month? <strong>{personal.favouriteMonth ?? "still to come"}</strong>.</p></>}
        {index===4 && <><div className="relative mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#141218] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[.16em] text-[#f6f1e7]"><Trophy className="h-3.5 w-3.5 text-[#ffd21f]"/> Your vibe this year</div><div className="relative my-3 max-w-[10ch] break-words text-[clamp(3rem,13vw,4.2rem)] font-black leading-[.94] tracking-[-.055em]">{personal.persona}</div><p className="relative mt-4 max-w-[27ch] text-lg font-medium leading-relaxed">{personal.personaLine}</p><p className="relative mt-8 text-xs font-black uppercase tracking-[.16em] opacity-55">Hii ni wewe kabisa.</p></>}
        {index===5 && <div className="relative rounded-[1.8rem] bg-[#f6f1e7] p-5 text-[#141218] shadow-[10px_10px_0_#141218] ring-1 ring-black/10 sm:p-6"><div className="mb-4 flex h-2.5"><i className="flex-1 bg-[#00a7d8]"/><i className="flex-1 bg-[#e5196f]"/><i className="flex-1 bg-[#ffd21f]"/><i className="flex-1 bg-[#141218]"/></div><div className="text-xs font-bold uppercase tracking-[.14em]">Muchera Wrapped {year}</div><h2 className="mt-3 break-words text-3xl font-black leading-tight">{personal.name || "Creator"}</h2><p className="mt-2 text-lg font-bold text-[#e5196f]">{personal.persona}</p><div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5"><div><small className="block text-[10px] font-bold uppercase tracking-[.08em] opacity-60">Orders</small><strong className="text-xl">{personal.orders.toLocaleString("en-KE")}</strong></div><div><small className="block text-[10px] font-bold uppercase tracking-[.08em] opacity-60">Pieces</small><strong className="text-xl">{personal.pieces.toLocaleString("en-KE")}</strong></div><div><small className="block text-[10px] font-bold uppercase tracking-[.08em] opacity-60">Top pick</small><strong className="break-words text-lg">{personal.topProduct}</strong></div><div><small className="block text-[10px] font-bold uppercase tracking-[.08em] opacity-60">Busiest month</small><strong className="text-lg">{personal.favouriteMonth ?? "—"}</strong></div></div><p className="mt-6 text-sm font-black">muchera.co.ke</p></div>}
      </motion.div></AnimatePresence>
      <div className="absolute bottom-5 left-6 right-6 z-30 flex items-center justify-between gap-3">
        {index===last ? <><button type="button" onClick={() => downloadCard(personal, year)} className="flex-1 rounded-full bg-[#141218] px-3 py-3.5 text-xs font-extrabold text-white"><span className="inline-flex items-center justify-center gap-1.5"><Download className="h-4 w-4"/> Save</span></button><button type="button" onClick={shareWrapped} className="flex-1 rounded-full border border-[#141218]/25 bg-white/80 px-3 py-3.5 text-xs font-extrabold text-[#141218]"><span className="inline-flex items-center justify-center gap-1.5"><Share2 className="h-4 w-4"/> Share</span></button><button type="button" onClick={() => goTo(0)} className="flex-1 rounded-full bg-[#141218] px-3 py-3.5 text-xs font-extrabold text-white">Replay</button></> : <><button type="button" onClick={() => goTo(index-1)} disabled={index===0} className="rounded-full border border-current/30 px-4 py-3 text-sm font-bold disabled:opacity-30">Back</button><span className="text-xs font-semibold opacity-60">Tap to continue</span><button type="button" onClick={() => goTo(index+1)} className="inline-flex items-center gap-2 rounded-full bg-white/90 px-5 py-3 text-sm font-extrabold text-[#141218]">Next <ArrowRight className="h-4 w-4"/></button></>}
      </div>
    </section>
    {data.isAdmin && <div className="mt-3 flex items-center justify-center"><button type="button" onClick={() => setBusinessView(true)} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/70 hover:text-white"><Trophy className="h-3.5 w-3.5"/> View private business recap</button></div>}
    <p className="mt-3 hidden items-center justify-center gap-2 text-center text-[10px] text-white/40 sm:flex"><Sparkles className="h-3 w-3"/> Your personal Muchera story · {year}</p>
  </main>;
}
