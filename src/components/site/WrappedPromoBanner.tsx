import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, X } from "lucide-react";
import { wrappedSeason } from "@/lib/wrapped-year";

/** Homepage card shown from 1 December to 31 January, while a new Wrapped is out. */
export function WrappedPromoBanner() {
  // Decided in the browser so a cached page never shows a stale season.
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    const season = wrappedSeason();
    if (season === null) return;
    try {
      if (window.localStorage.getItem(`muchera-wrapped-dismissed-${season}`)) return;
    } catch {
      // Storage can be unavailable; show the card anyway.
    }
    setYear(season);
  }, []);

  if (year === null) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(`muchera-wrapped-dismissed-${year}`, "1");
    } catch {
      // Without storage the card returns on the next visit.
    }
    setYear(null);
  };

  return (
    <aside aria-label={`Muchera Wrapped ${year}`} className="mx-auto w-full max-w-5xl px-4 pb-4 pt-6">
      <div className="rounded-[20px] p-[3px]" style={{ background: "linear-gradient(105deg,#00a7d8,#00a7d8 45%,#e5196f 55%,#e5196f)", boxShadow: "0 8px 30px #00a7d855" }}>
        <div className="relative overflow-hidden rounded-[17px] px-5 py-5 text-white" style={{ background: "#141218" }}>
          <span aria-hidden className="pointer-events-none absolute right-3 top-10 select-none text-[96px] font-black leading-none" style={{ color: "transparent", WebkitTextStroke: "1px rgba(255,255,255,.3)" }}>{year}</span>
          <span aria-hidden className="absolute -bottom-12 -right-8 h-32 w-32 rounded-full opacity-90" style={{ background: "#00a7d8" }} />
          <p className="relative mb-2 w-fit rounded-md bg-white px-2.5 py-0.5 text-xs font-bold text-neutral-900">New</p>
          <p className="relative text-lg font-extrabold">Your Muchera {year} is here</p>
          <p className="relative mt-1 text-sm text-white/90">Your year with us, told in stories</p>
          <Link to="/wrapped" className="relative mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-neutral-900">
            Replay my year <ChevronRight className="h-4 w-4" />
          </Link>
          <button type="button" onClick={dismiss} aria-label="Hide Wrapped card" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white text-neutral-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
