import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Download, RotateCcw, Share2, X } from "lucide-react";

export type WrappedTheme = {
  brand: string;
  font: string;
  /** Dark brand ground. */
  deep: string;
  /** Pale tint, used as paper and for highlights. */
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
      /** The printed thing this slide is drawn as. */
      object: "ticket" | "stack" | "stamp";
      sticker: string;
      label: string;
      value: string;
      sub: string;
      rows: Array<[string, string]>;
      tip: string;
    }
  | { kind: "persona"; name: string; saying: string; facts: Array<[string, string]> }
  | { kind: "summary"; title: string; pill: string; tiles: Array<[string, string]> };

const WIDTH = 390;
const HEIGHT = 720;
const SECONDS = 6;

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
    <div className="absolute inset-0 text-[#141218]" style={{ background: theme.deep }}>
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
          <p className="wr-rise w-full border-[3px] bg-[#fff] px-3 py-3 text-base font-extrabold uppercase leading-snug" style={{ borderColor: theme.deep }}>
            {slide.saying}
          </p>
        </div>
      </div>
    </div>
  );
}

function Intro({ slide, theme }: { slide: Extract<StorySlide, { kind: "intro" }>; theme: WrappedTheme }) {
  return (
      <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
        <Watermark text={theme.brand.split(" ")[0]!} />
        <div aria-hidden className="absolute -left-24 top-24 h-72 w-72" style={{ background: theme.accent, clipPath: scallop(14, 45) }} />
        <div aria-hidden className="absolute -bottom-28 -right-20 h-64 w-64 rounded-[45%_55%_40%_60%]" style={{ background: theme.pop }} />
        <div className="absolute inset-x-8 bottom-44">
          <p className="wr-rise text-xl font-semibold">{slide.kicker}</p>
          <h1 className="wr-rise mt-3 text-[58px] font-extrabold leading-[1.02] tracking-tight">{slide.title}</h1>
          <p className="wr-rise mt-5 text-lg opacity-90">{slide.note}</p>
        </div>
      </div>
    );
}

/** Fixed colours with strong contrast. They must not follow the site's light or dark theme. */
const INK = "#141218";
const PAPER = "#ffffff";
const BLOCKS = {
  ticket: { ground: "#b80f58", text: PAPER },
  stack: { ground: "#0b4f99", text: PAPER },
  stamp: { ground: "#ffd21f", text: INK },
} as const;

/** A colour block for the headline, then the figure in ink on white. */
function Stat({ slide }: { slide: Extract<StorySlide, { kind: "stat" }> }) {
  const block = BLOCKS[slide.object];
  const long = slide.value.length;
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: PAPER, color: INK }}>
      <div className="flex h-[280px] shrink-0 flex-col justify-end px-7 pb-7" style={{ background: block.ground, color: block.text }}>
        <p className="text-lg font-bold">{slide.kicker}</p>
        <h1 className="wr-rise mt-2 text-[38px] font-black leading-[1.05] tracking-tight" style={{ color: block.text }}>{slide.title}</h1>
      </div>
      <div className="px-7 pt-7">
        <p className="text-lg font-bold">{slide.label}</p>
        <p
          className="wr-feed mt-1 break-words font-black leading-[0.95] tracking-tighter"
          style={{ fontSize: long > 14 ? 40 : long > 8 ? 52 : long > 4 ? 88 : 128 }}
        >
          {slide.value}
        </p>
        <dl className="mt-6">
          {slide.rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 border-t-[3px] py-3 text-lg" style={{ borderColor: INK }}>
              <dt className="font-semibold">{label}</dt>
              <dd className="text-right font-black">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="absolute inset-x-7 bottom-[76px] text-base font-bold leading-snug">{slide.tip}</p>
    </div>
  );
}

/** The year as four solid bands. */
const BANDS = [BLOCKS.stamp, BLOCKS.ticket, BLOCKS.stack, { ground: PAPER, text: INK }];

function Summary({ slide }: { slide: Extract<StorySlide, { kind: "summary" }> }) {
  return (
    <div className="absolute inset-0" style={{ background: INK, color: PAPER }}>
      <div className="absolute inset-x-6 top-[86px]">
        <h1 className="wr-rise text-[34px] font-black leading-[1.08] tracking-tight" style={{ color: PAPER }}>{slide.title}</h1>
        <p className="mt-2 text-xl font-bold" style={{ color: "#ffd21f" }}>{slide.pill}</p>
        <dl className="mt-4">
          {slide.tiles.map(([label, value], i) => (
            <div key={label} className="wr-rise flex h-[88px] items-center justify-between gap-3 px-4" style={{ background: BANDS[i % 4]!.ground, color: BANDS[i % 4]!.text }}>
              <dt className="shrink-0 text-base font-bold">{label}</dt>
              <dd className="text-right font-black leading-tight" style={{ fontSize: value.length > 12 ? 22 : 40 }}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Slide({ slide, theme }: { slide: StorySlide; theme: WrappedTheme }) {
  if (slide.kind === "intro") return <Intro slide={slide} theme={theme} />;
  if (slide.kind === "persona") return <Kanga slide={slide} theme={theme} />;
  if (slide.kind === "summary") return <Summary slide={slide} />;
  return <Stat slide={slide} />;
}

/** A 1080×1920 picture of the year-in-review slide. */
function saveCard(slide: Extract<StorySlide, { kind: "summary" }>, theme: WrappedTheme, fileName: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const write = (value: string, x: number, y: number, size: number, max: number, color: string, align: CanvasTextAlign = "left") => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = `900 ${size}px ${theme.font}`;
    ctx.fillText(value, x, y, max);
  };
  box(INK, 0, 0, 1080, 1920);
  write(theme.brand, 80, 180, 44, 920, PAPER);
  // Two lines, so a long name doesn't squash the headline.
  const words = slide.title.split(" ");
  const half = Math.ceil(words.length / 2);
  write(words.slice(0, half).join(" "), 80, 340, 88, 920, PAPER);
  write(words.slice(half).join(" "), 80, 440, 88, 920, PAPER);
  write(slide.pill, 80, 530, 52, 920, "#ffd21f");
  slide.tiles.forEach(([label, value], i) => {
    const band = BANDS[i % 4]!;
    const y = 620 + i * 270;
    box(band.ground, 80, y, 920, 270);
    write(label, 130, y + 155, 44, 300, band.text);
    write(value, 950, y + 170, 96, 520, band.text, "right");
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

  const onLight = slide.kind === "stat" && slide.object === "stamp";
  // Only the stat slides have a white lower half behind the button.
  const lightFoot = slide.kind === "stat";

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
    <div role="main" className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-black">
      <style>{`
        @keyframes wr-feed{from{opacity:0;transform:translateY(-40px)}}
        @keyframes wr-thump{from{opacity:0;transform:scale(1.7) rotate(8deg)}}
        @keyframes wr-rise{from{opacity:0;transform:translateY(20px)}}
        @keyframes wr-drop{from{opacity:0;transform:translateY(60px) rotate(0)}to{transform:rotate(-2deg)}}
        @keyframes wr-pop{from{transform:scale(0) rotate(-60deg)}}
        .wr-rise{animation:wr-rise .5s ease-out both}
        .wr-drop{transform:rotate(-2deg);animation:wr-drop .6s cubic-bezier(.2,.8,.2,1) both}
        .wr-feed{animation:wr-feed .6s cubic-bezier(.2,.8,.2,1) both}
        .wr-stamp{transform:rotate(-8deg);animation:wr-thump .45s .25s cubic-bezier(.3,1.3,.5,1) both}
        .wr-fan-a{transform:rotate(9deg)}.wr-fan-b{transform:rotate(-7deg)}
        .wr-pop{animation:wr-pop .6s .3s cubic-bezier(.3,1.5,.5,1) both}
        @media(prefers-reduced-motion:reduce){.wr-rise,.wr-drop,.wr-pop,.wr-feed,.wr-stamp{animation:none}}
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

          <div className={`absolute inset-x-4 top-3 flex gap-1.5 ${onLight ? "text-[#141218]" : "text-white"}`}>
            {slides.map((_, i) => (
              <span key={i} className="relative h-1 flex-1 overflow-hidden rounded-full">
                <span className="absolute inset-0 bg-current opacity-30" />
                <span className="absolute inset-y-0 left-0 bg-current" style={{ width: `${i < index || (i === index && index === last) ? 100 : i === index ? progress : 0}%` }} />
              </span>
            ))}
          </div>
          <div className="absolute inset-x-4 top-7 flex items-center justify-between">
            <div className="rounded-xl bg-[#fff] px-3 py-1.5 text-[#141218] [&_img]:![filter:brightness(0)]">{logo}</div>
            <div className="flex items-center gap-2">
              {ownerButton}
              <a href="/" aria-label="Close Wrapped" className="grid h-9 w-9 place-items-center rounded-full bg-[#fff] text-[#141218]">
                <X className="h-5 w-5" />
              </a>
            </div>
          </div>

          {slide.kind === "summary" ? (
            <div className="absolute inset-x-5 bottom-5 flex gap-2">
              <button type="button" onClick={share} className={`${buttonStyle} bg-[#fff] text-[#141218]`}>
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
              className={`absolute inset-x-0 bottom-5 mx-auto w-40 rounded-full py-2 text-sm font-bold ${lightFoot ? "text-[#141218]" : "text-white"}`}
            >
              {index === 0 ? "Tap kuanza" : "Tap kuendelea"}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
