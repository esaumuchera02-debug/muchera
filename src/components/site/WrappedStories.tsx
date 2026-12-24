import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Download, RotateCcw, Share2, X } from "lucide-react";

export type WrappedTheme = {
  brand: string;
  watermark: string;
  font: string;
  /** Dark brand ground and the slightly lighter shade used for its pattern. */
  deep: string;
  shape: string;
  /** Pale tint of the brand colour, for headlines and the tip box. */
  pale: string;
  accent: string;
  /** Second colour for blobs and the persona ground. */
  pop: string;
  sun: string;
};

export type StorySlide =
  | { kind: "intro"; kicker: string; title: string; note: string }
  | {
      kind: "stat";
      kicker: string;
      title: string;
      sticker: string;
      label: string;
      value: string;
      sub: string;
      rows: Array<[string, string]>;
      tip: string;
      /** Optional [ground, pattern] pair to vary the colour from slide to slide. */
      colors?: [string, string];
    }
  | { kind: "persona"; name: string; saying: string; facts: Array<[string, string]> }
  | { kind: "summary"; title: string; pill: string; tiles: Array<[string, string]> };

const WIDTH = 390;
const HEIGHT = 720;
const SECONDS = 6;

/** Semicircles, petals and bursts on a 3-column grid, drawn once in the pattern shade. */
function pattern(color: string) {
  const burst = Array.from({ length: 8 }, (_, i) =>
    `<rect x='-5' y='-48' width='10' height='44' transform='rotate(${i * 45})'/>`,
  ).join("");
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='390' height='130' fill='${color}'>` +
    `<g transform='translate(52 65)'>${burst}</g>` +
    `<path d='M147 14h96a48 48 0 0 1-96 0zM147 70h96a48 48 0 0 1-96 0z'/>` +
    `<path d='M290 17c30 0 46 16 46 46-30 0-46-16-46-46zm94 0c0 30-16 46-46 46 0-30 16-46 46-46zm-94 96c0-30 16-46 46-46 0 30-16 46-46 46zm94 0c-30 0-46-16-46-46 30 0 46 16 46 46z'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const scallop = (points: number, inner: number) =>
  `polygon(${Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points;
    const r = i % 2 ? inner : 50;
    return `${50 + r * Math.cos(a)}% ${50 + r * Math.sin(a)}%`;
  }).join(",")})`;

function Watermark({ text }: { text: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 9 }, (_, i) => (
        <div
          key={i}
          className="whitespace-nowrap text-center font-black uppercase leading-[84px]"
          style={{ fontSize: 76, color: "transparent", WebkitTextStroke: "1px rgba(255,255,255,.09)" }}
        >
          {text}
        </div>
      ))}
    </div>
  );
}

/** The pindo: the repeating border that frames a kanga. */
function pindo(ink: string, dot: string) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26'>` +
    `<path d='M13 1l12 12-12 12L1 13z' fill='${ink}'/><circle cx='13' cy='13' r='4' fill='${dot}'/>` +
    `<circle cx='0' cy='0' r='3' fill='${ink}'/><circle cx='26' cy='0' r='3' fill='${ink}'/>` +
    `<circle cx='0' cy='26' r='3' fill='${ink}'/><circle cx='26' cy='26' r='3' fill='${ink}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** The persona, laid out like a kanga: pindo border, mji in the middle, jina at the foot. */
function Kanga({ slide, theme }: { slide: Extract<StorySlide, { kind: "persona" }>; theme: WrappedTheme }) {
  return (
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.deep }}>
      <div
        className="absolute inset-x-3 bottom-14 top-[78px] p-[26px]"
        style={{ backgroundColor: theme.sun, backgroundImage: pindo(theme.deep, theme.pale) }}
      >
        <div className="flex h-full flex-col items-center justify-between border-[5px] p-3 text-center" style={{ background: theme.pale, borderColor: theme.deep }}>
          <p className="text-2xl font-extrabold">Wewe ni</p>
          <div className="wr-pop relative grid h-[272px] w-[272px] shrink-0 place-items-center">
            <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full">
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  d="M0-99C16-86 16-66 0-55-16-66-16-86 0-99Z"
                  fill={i % 2 ? theme.pop : theme.accent}
                  stroke={theme.deep}
                  strokeWidth="2.5"
                  transform={`rotate(${i * 22.5})`}
                />
              ))}
              <circle r="71" fill={theme.deep} />
              <circle r="64" fill="none" stroke={theme.sun} strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" />
            </svg>
            <h1 className="relative w-[170px] text-[27px] font-extrabold leading-[1.1] text-white">{slide.name}</h1>
          </div>
          <dl className="grid w-full grid-cols-3 gap-1">
            {slide.facts.map(([value, label]) => (
              <div key={label}>
                <dd className="text-xl font-extrabold leading-tight">{value}</dd>
                <dt className="text-xs font-semibold leading-tight">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="wr-rise w-full border-[3px] bg-white px-3 py-3 text-base font-extrabold uppercase leading-snug" style={{ borderColor: theme.deep }}>
            {slide.saying}
          </p>
        </div>
      </div>
    </div>
  );
}

function Slide({ slide, theme }: { slide: StorySlide; theme: WrappedTheme }) {
  if (slide.kind === "intro")
    return (
      <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
        <Watermark text={theme.watermark} />
        <div aria-hidden className="absolute -left-24 top-24 h-72 w-72" style={{ background: theme.accent, clipPath: scallop(14, 45) }} />
        <div aria-hidden className="absolute -bottom-28 -right-20 h-64 w-64 rounded-[45%_55%_40%_60%]" style={{ background: theme.pop }} />
        <div className="absolute inset-x-8 bottom-44">
          <p className="wr-rise text-xl font-semibold">{slide.kicker}</p>
          <h1 className="wr-rise mt-3 text-[58px] font-extrabold leading-[1.02] tracking-tight">{slide.title}</h1>
          <p className="wr-rise mt-5 text-lg opacity-90">{slide.note}</p>
        </div>
      </div>
    );

  if (slide.kind === "stat")
    return (
      <div
        className="absolute inset-0"
        style={{ backgroundColor: slide.colors?.[0] ?? theme.deep, backgroundImage: pattern(slide.colors?.[1] ?? theme.shape) }}
      >
        <div className="absolute inset-x-6 top-[92px]">
          <p className="text-base font-semibold text-white">{slide.kicker}</p>
          <h1 className="wr-rise mt-2 text-[34px] font-extrabold leading-[1.12]" style={{ color: theme.pale }}>
            {slide.title}
          </h1>
        </div>
        <div className="wr-drop absolute inset-x-7 top-[248px] rounded-3xl bg-white p-6 text-neutral-900 shadow-2xl">
          <div
            aria-hidden
            className="wr-pop absolute -right-5 -top-9 grid h-24 w-24 place-items-center text-xl font-extrabold"
            style={{ background: theme.pale, color: theme.deep, clipPath: scallop(16, 45) }}
          >
            {slide.sticker}
          </div>
          <p className="text-base font-bold">{slide.label}</p>
          <p
            className="mt-1 break-words font-extrabold leading-tight tracking-tight"
            style={{ color: theme.deep, fontSize: slide.value.length > 14 ? 28 : slide.value.length > 8 ? 38 : 54 }}
          >
            {slide.value}
          </p>
          <p className="mt-1 text-sm text-neutral-500">{slide.sub}</p>
          {slide.rows.map(([label, value]) => (
            <div key={label} className="mt-3 flex justify-between gap-4 border-t-2 border-dotted border-neutral-200 pt-3 text-base font-bold">
              <span className="text-neutral-500">{label}</span>
              <span className="text-right">{value}</span>
            </div>
          ))}
        </div>
        <p className="absolute inset-x-6 bottom-20 rounded-2xl p-4 text-base font-bold leading-snug text-neutral-900" style={{ background: theme.pale }}>
          {slide.tip}
        </p>
      </div>
    );

  if (slide.kind === "persona") return <Kanga slide={slide} theme={theme} />;

  return (
    <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
      <Watermark text={theme.watermark} />
      <div aria-hidden className="absolute -left-28 top-44 h-64 w-64" style={{ background: theme.accent, clipPath: scallop(14, 45) }} />
      <div aria-hidden className="absolute -right-20 bottom-24 h-52 w-44 rounded-[55%_45%_60%_40%]" style={{ background: theme.pop }} />
      <div className="absolute inset-x-6 top-[88px]">
        <p className="text-base font-semibold">Mwaka yako kwa ufupi</p>
        <h1 className="wr-rise mt-2 text-[34px] font-extrabold leading-tight">{slide.title}</h1>
        <p className="mt-3 inline-block rounded-full bg-white/20 px-4 py-2 text-sm font-bold">{slide.pill}</p>
        <dl className="mt-5 grid grid-cols-2 gap-3">
          {slide.tiles.map(([label, value]) => (
            <div key={label} className="wr-rise min-h-[104px] rounded-2xl border border-white/60 p-3.5">
              <dt className="text-sm font-semibold">{label}</dt>
              <dd className="mt-2 break-words font-extrabold leading-tight" style={{ fontSize: value.length > 8 ? 21 : 30 }}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/** A 1080×1920 picture of the year-in-review slide. */
function saveCard(slide: Extract<StorySlide, { kind: "summary" }>, theme: WrappedTheme, fileName: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const write = (value: string, x: number, y: number, size: number, max = 920, color = "#fff") => {
    ctx.fillStyle = color;
    ctx.font = `800 ${size}px ${theme.font}`;
    ctx.fillText(value, x, y, max);
  };
  const blob = (color: string, x: number, y: number, r: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.fillStyle = theme.deep;
  ctx.fillRect(0, 0, 1080, 1920);
  blob(theme.accent, -60, 700, 340);
  blob(theme.pop, 1120, 1560, 260);
  write(theme.brand, 80, 180, 44);
  write("Mwaka yako kwa ufupi", 80, 290, 44);
  write(slide.title, 80, 400, 88);
  write(slide.pill, 80, 490, 42, 920, theme.pale);
  slide.tiles.forEach(([label, value], i) => {
    const x = 80 + (i % 2) * 475;
    const y = 570 + Math.floor(i / 2) * 290;
    ctx.strokeStyle = "rgba(255,255,255,.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, 445, 260, 44);
    ctx.stroke();
    write(label, x + 36, y + 80, 36, 373);
    write(value, x + 36, y + 180, 72, 373);
  });
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  link.click();
}

const buttonStyle = "flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-extrabold";

export function WrappedStories({
  slides,
  theme,
  logo,
  shareText,
  fileName,
  ownerButton,
}: {
  slides: StorySlide[];
  theme: WrappedTheme;
  logo: ReactNode;
  shareText: string;
  fileName: string;
  ownerButton?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const downAt = useRef(0);
  const last = slides.length - 1;
  const slide = slides[Math.min(index, last)]!;
  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(last, next)));
    setProgress(0);
  };

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT, 1.2));
    fit();
    window.addEventListener("resize", fit);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("resize", fit);
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (held || index === last || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setProgress((p) => p + 100 / (SECONDS * 20)), 50);
    return () => window.clearInterval(timer);
  }, [held, index, last]);

  useEffect(() => {
    if (progress >= 100) go(index + 1);
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ text: shareText, url });
      else {
        await navigator.clipboard.writeText(`${shareText} ${url}`);
        setCopied(true);
      }
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  return (
    <main className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-black">
      <style>{`
        @keyframes wr-rise{from{opacity:0;transform:translateY(20px)}}
        @keyframes wr-drop{from{opacity:0;transform:translateY(60px) rotate(0)}to{transform:rotate(-4deg)}}
        @keyframes wr-pop{from{transform:scale(0) rotate(-60deg)}}
        .wr-rise{animation:wr-rise .5s ease-out both}
        .wr-drop{transform:rotate(-4deg);animation:wr-drop .6s cubic-bezier(.2,.8,.2,1) both}
        .wr-pop{animation:wr-pop .6s .3s cubic-bezier(.3,1.5,.5,1) both}
        @media(prefers-reduced-motion:reduce){.wr-rise,.wr-drop,.wr-pop{animation:none}}
      `}</style>
      <div style={{ width: WIDTH * scale, height: HEIGHT * scale }}>
        <section
          aria-roledescription="carousel"
          aria-label={`${theme.brand} Wrapped, story ${index + 1} of ${slides.length}`}
          className="relative touch-manipulation select-none overflow-hidden"
          style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})`, transformOrigin: "top left", fontFamily: theme.font } as CSSProperties}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button,a")) return;
            downAt.current = Date.now();
            setHeld(true);
          }}
          onPointerCancel={() => {
            downAt.current = 0;
            setHeld(false);
          }}
          onPointerUp={(event) => {
            const started = downAt.current;
            downAt.current = 0;
            setHeld(false);
            if (!started || Date.now() - started > 300) return;
            const box = event.currentTarget.getBoundingClientRect();
            go(event.clientX - box.left < box.width * 0.3 ? index - 1 : index + 1);
          }}
        >
          <div key={index} aria-live="polite" className="absolute inset-0">
            <Slide slide={slide} theme={theme} />
          </div>

          <div className="absolute inset-x-4 top-3 flex gap-1.5 text-white">
            {slides.map((_, i) => (
              <span key={i} className="relative h-1 flex-1 overflow-hidden rounded-full">
                <span className="absolute inset-0 bg-current opacity-30" />
                <span className="absolute inset-y-0 left-0 bg-current" style={{ width: `${i < index || (i === index && index === last) ? 100 : i === index ? progress : 0}%` }} />
              </span>
            ))}
          </div>
          <div className="absolute inset-x-4 top-7 flex items-center justify-between">
            <div className="rounded-xl bg-white px-3 py-1.5 text-neutral-900">{logo}</div>
            <div className="flex items-center gap-2">
              {ownerButton}
              <a href="/" aria-label="Close Wrapped" className="grid h-9 w-9 place-items-center rounded-full bg-white text-neutral-900">
                <X className="h-5 w-5" />
              </a>
            </div>
          </div>

          {slide.kind === "summary" ? (
            <div className="absolute inset-x-5 bottom-5 flex gap-2">
              <button type="button" onClick={share} className={`${buttonStyle} bg-white text-neutral-900`}>
                <Share2 className="h-4 w-4" /> {copied ? "Copied" : "Share"}
              </button>
              <button type="button" onClick={() => saveCard(slide, theme, fileName)} className={buttonStyle} style={{ background: theme.pale, color: theme.deep }}>
                <Download className="h-4 w-4" /> Save card
              </button>
              <button type="button" onClick={() => go(0)} aria-label="Replay" className="grid h-12 w-12 place-items-center rounded-full border border-white/60 text-white">
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => go(index + 1)}
              className={`absolute inset-x-0 bottom-5 mx-auto w-40 rounded-full py-2 text-sm font-bold text-white`}
            >
              {index === 0 ? "Tap kuanza" : "Tap kuendelea"}
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
