import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Download, Music2, RotateCcw, Share2, VolumeX, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export type WrappedTheme = {
  brand: string;
  edition?: string;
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
  | { kind: "monthly"; kicker: string; title: string; months: Array<[string, number]>; busiestMonth: string | null; tip: string }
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
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.deep }}>
      <div
        className="absolute inset-x-3 bottom-[148px] top-[78px] p-[20px]"
        style={{ backgroundColor: theme.sun, backgroundImage: pindo(theme.deep, theme.pale) }}
      >
        <div className="flex h-full flex-col items-center justify-between border-[5px] p-3 text-center" style={{ background: theme.pale, borderColor: theme.deep }}>
          <p className="text-2xl font-extrabold">You are</p>
          <div className="wr-pop relative grid h-[224px] w-[224px] shrink-0 place-items-center">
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

type StatSlide = Extract<StorySlide, { kind: "stat" }>;

const valueSize = (value: string, big: number) => (value.length > 14 ? big * 0.45 : value.length > 8 ? big * 0.6 : value.length > 4 ? big * 0.85 : big);

function Intro({ slide, theme, year }: { slide: Extract<StorySlide, { kind: "intro" }>; theme: WrappedTheme; year: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden text-white" style={{ background: theme.deep }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -right-5 top-[105px] select-none font-black leading-none tracking-[-.1em]" style={{ fontSize: 300, color: "rgba(255,255,255,.045)" }}>{year}</span>
        <span className="absolute -left-10 bottom-[110px] select-none font-black leading-none tracking-[-.1em]" style={{ fontSize: 250, color: "rgba(255,255,255,.035)" }}>{year}</span>
      </div>
      <div className="absolute inset-x-8 top-[122px] bottom-[112px] flex flex-col items-center justify-between text-center">
        <p className="wr-rise text-[10px] font-bold uppercase tracking-[.24em] text-white/60">{year} · WRAPPED · EDITION</p>
        <div className="flex w-full flex-col items-center">
          <p className="wr-rise text-xl font-semibold tracking-tight text-white/80">{slide.kicker}</p>
          <h1 className="wr-rise mt-5 max-w-[10ch] text-[clamp(3rem,14vw,4.1rem)] font-semibold leading-[.94] tracking-[-.06em]">{slide.title}</h1>
          <div aria-hidden className="wr-rise mt-7 flex h-[5px] w-36 overflow-hidden rounded-full">
            {[theme.accent, theme.pop, theme.sun, theme.pale].map((color, i) => <span key={i} className="flex-1" style={{ background: color }} />)}
          </div>
          <p className="wr-rise mt-6 max-w-[26ch] text-sm leading-relaxed text-white/70">{slide.note}</p>
        </div>
        <p className="wr-rise text-[10px] font-bold uppercase tracking-[.24em] text-white/50">MUCHERA ORIGIN · NAIROBI</p>
      </div>
    </div>
  );
}

/** A counter job ticket: punched, perforated, with a stub. */
function Ticket({ slide, theme }: { slide: StatSlide; theme: WrappedTheme }) {
  const hole = "absolute -top-3 h-6 w-6 rounded-full";
  return (
    <div className="absolute inset-0 overflow-hidden text-neutral-900" style={{ background: theme.sun }}>
      <div className="absolute inset-x-6 top-[82px]">
        <p className="text-sm font-bold">{slide.kicker}</p>
        <h1 className="wr-rise mt-1 text-[28px] font-black leading-[1.05]">{slide.title}</h1>
      </div>
      <div className="wr-feed absolute inset-x-7 top-[190px] bottom-[148px] overflow-hidden bg-white shadow-[8px_10px_0_rgba(0,0,0,.22)]">
        <div className="flex items-center justify-between px-4 py-2.5 text-xs font-extrabold text-white" style={{ background: theme.deep }}>
          <span>Job ticket</span>
          <span>{slide.sticker}</span>
        </div>
        <div className="px-4 pb-3 pt-3 text-center">
          <p className="text-sm font-bold">{slide.label}</p>
          <p className="break-words font-black leading-none tracking-tighter" style={{ fontSize: valueSize(slide.value, 88) }}>{slide.value}</p>
          <p className="mt-1 text-xs text-neutral-500">{slide.sub}</p>
        </div>
        <div className="relative border-t-[3px] border-dashed border-neutral-300">
          <span aria-hidden className={`${hole} -left-3`} style={{ background: theme.sun }} />
          <span aria-hidden className={`${hole} -right-3`} style={{ background: theme.sun }} />
        </div>
        <dl className="px-4 py-2">
          {slide.rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-1 text-sm font-bold leading-tight">
              <dt className="min-w-0 text-neutral-500">{label}</dt>
              <dd className="max-w-[58%] break-words text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <div aria-hidden className="mx-4 mb-3 h-7" style={{ background: "repeating-linear-gradient(90deg,#000 0 3px,transparent 3px 6px,#000 6px 7px,transparent 7px 12px)" }} />
      </div>
      <p className="absolute inset-x-7 bottom-[92px] text-center text-sm font-extrabold leading-snug">{slide.tip}</p>
    </div>
  );
}

/** A stack of fresh prints on the proofing table, with crop marks and ink bar. */
function Stack({ slide, theme }: { slide: StatSlide; theme: WrappedTheme }) {
  return (
    <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
      <div className="absolute inset-x-7 top-[88px]">
        <p className="text-base font-bold" style={{ color: theme.pale }}>{slide.kicker}</p>
        <h1 className="wr-rise mt-1 text-[30px] font-black leading-[1.1]">{slide.title}</h1>
      </div>
      <div className="absolute left-12 right-12 top-[226px] bottom-[178px] text-neutral-900">
        <div aria-hidden className="wr-fan-a absolute inset-0" style={{ background: theme.pop }} />
        <div aria-hidden className="wr-fan-b absolute inset-0" style={{ background: theme.accent }} />
        <div className="wr-feed absolute inset-0 flex flex-col items-center justify-center bg-white px-4 text-center shadow-2xl">
          {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "bottom-3 left-3 border-b-2 border-l-2", "bottom-3 right-3 border-b-2 border-r-2"].map((corner) => (
            <span key={corner} aria-hidden className={`absolute h-5 w-5 border-neutral-900 ${corner}`} />
          ))}
          <p className="text-base font-bold">{slide.label}</p>
          <p className="break-words font-black leading-none tracking-tighter" style={{ fontSize: valueSize(slide.value, 104) }}>{slide.value}</p>
          <p className="mt-2 text-sm text-neutral-500">{slide.sub}</p>
          <div aria-hidden className="mt-5 flex">
            {[theme.accent, theme.pop, theme.sun, theme.deep].map((color, i) => (
              <span key={i} className="h-4 w-8" style={{ background: color }} />
            ))}
          </div>
          {slide.rows.map(([label, value]) => (
            <p key={label} className="mt-4 text-sm font-bold">{label}: {value}</p>
          ))}
        </div>
      </div>
      <p className="absolute inset-x-7 bottom-[104px] text-center text-base font-extrabold leading-snug" style={{ color: theme.pale }}>{slide.tip}</p>
    </div>
  );
}

/** A big rubber stamp pressed on paper. */
function Stamp({ slide, theme }: { slide: StatSlide; theme: WrappedTheme }) {
  return (
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.pale }}>
      <div className="absolute inset-x-7 top-[88px]">
        <p className="text-base font-bold">{slide.kicker}</p>
        <h1 className="wr-rise mt-1 text-[30px] font-black leading-[1.1]">{slide.title}</h1>
      </div>
      <div className="wr-stamp absolute left-[50px] top-[200px] h-[290px] w-[290px]">
        <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full" fill="none" stroke={theme.deep}>
          <circle r="97" strokeWidth="4" />
          <circle r="90" strokeWidth="1" />
          <circle r="66" strokeWidth="1.5" />
          <path id="wr-ring" d="M0-74a74 74 0 1 1-.1 0" stroke="none" />
          <text fill={theme.deep} stroke="none" fontSize="12" fontWeight="800">
            <textPath href="#wr-ring" textLength="462">{`${theme.brand} \u2605 ${slide.label} \u2605 ${theme.brand} \u2605`}</textPath>
          </text>
        </svg>
        <p className="absolute inset-0 grid place-items-center">
          <span className="block w-[282px] border-y-4 px-3 py-3 text-center font-black uppercase leading-[1.05]" style={{ background: theme.deep, borderColor: theme.accent, color: "#fff", fontSize: slide.value.length > 16 ? 24 : 30 }}>
            {slide.value}
          </span>
        </p>
      </div>
      <div className="absolute inset-x-7 bottom-[104px] text-center">
        {slide.rows.map(([label, value]) => (
          <p key={label} className="text-base font-bold">{label}: {value}</p>
        ))}
        <p className="mt-2 text-base font-extrabold leading-snug">{slide.tip}</p>
      </div>
    </div>
  );
}

/** A poster taped to the wall: the year on one page. */
function Poster({ slide, theme, year }: { slide: Extract<StorySlide, { kind: "summary" }>; theme: WrappedTheme; year: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden text-neutral-900" style={{ background: theme.deep }}>
      <div className="absolute inset-x-6 top-[96px] bottom-[112px] flex flex-col justify-center">
        <div className="relative flex min-h-0 flex-1 flex-col border border-black/10 px-5 pb-5 pt-6 shadow-2xl" style={{ background: theme.pale }}>
          <p className="text-center text-[9px] font-black uppercase tracking-[.22em] opacity-55">{year} · MUCHERA ORIGIN</p>
          <h1 className="mt-4 text-center text-[30px] font-black leading-[1.02]">{slide.title}</h1>
          <p className="mt-3 self-center rounded-full px-4 py-2 text-center text-sm font-extrabold text-white" style={{ background: theme.deep }}>{slide.pill}</p>
          <dl className="mt-5 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2">
            {slide.tiles.map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-col justify-between rounded-xl border border-black/10 bg-white/55 p-3">
                <dt className="text-[10px] font-bold uppercase tracking-[.12em] text-neutral-500">{label}</dt>
                <dd className="mt-2 break-words text-[clamp(1rem,5vw,1.65rem)] font-black leading-[1.05]">{value}</dd>
              </div>
            ))}
          </dl>
          <div aria-hidden className="mt-4 flex h-2 shrink-0 overflow-hidden rounded-full">
            {[theme.accent, theme.pop, theme.sun, theme.deep].map((color, i) => <span key={i} className="flex-1" style={{ background: color }} />)}
          </div>
          <p className="mt-3 text-center text-[9px] font-black uppercase tracking-[.2em] text-neutral-500">MUCHERA ORIGIN · NAIROBI</p>
        </div>
      </div>
    </div>
  );
}

function Monthly({ slide, theme }: { slide: Extract<StorySlide, { kind: "monthly" }>; theme: WrappedTheme }) {
  const max = Math.max(1, ...slide.months.map(([, value]) => value));
  return (
    <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
      <div className="absolute inset-x-7 top-[88px]">
        <p className="text-base font-bold" style={{ color: theme.pale }}>{slide.kicker}</p>
        <h1 className="wr-rise mt-1 text-[32px] font-black leading-[1.05]">{slide.title}</h1>
      </div>
      <div className="absolute inset-x-7 top-[230px] bottom-[158px] overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
        <div className="flex h-[205px] items-end gap-1.5">
          {slide.months.map(([month, value]) => (
            <div key={month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[10px] font-bold text-white/75">{value || ""}</span>
              <div className="w-full rounded-t-md" style={{ height: `${Math.max(value ? 7 : 2, value / max * 190)}px`, background: slide.busiestMonth === month ? theme.sun : theme.accent, opacity: value ? 1 : .2 }} />
              <span className="text-[9px] font-semibold text-white/65">{month}</span>
            </div>
          ))}
        </div>
        <p className="mt-5 border-t border-white/15 pt-4 text-sm font-extrabold" style={{ color: theme.sun }}>
          Busiest month: {slide.busiestMonth ?? "Still to come"}
        </p>
      </div>
      <p className="absolute inset-x-7 bottom-[104px] text-center text-base font-extrabold leading-snug" style={{ color: theme.pale }}>{slide.tip}</p>
    </div>
  );
}

function Slide({ slide, theme, year }: { slide: StorySlide; theme: WrappedTheme; year: number }) {
  let content: ReactNode;
  if (slide.kind === "intro") content = <Intro slide={slide} theme={theme} year={year} />;
  else if (slide.kind === "persona") content = <Kanga slide={slide} theme={theme} />;
  else if (slide.kind === "summary") content = <Poster slide={slide} theme={theme} year={year} />;
  else if (slide.kind === "monthly") content = <Monthly slide={slide} theme={theme} />;
  else if (slide.object === "ticket") content = <Ticket slide={slide} theme={theme} />;
  else if (slide.object === "stack") content = <Stack slide={slide} theme={theme} />;
  else content = <Stamp slide={slide} theme={theme} />;
  return (
    <div className="wr-editorial absolute inset-0 overflow-hidden" data-slide-kind={slide.kind}>
      {content}
      <div aria-hidden className="wr-editorial-frame pointer-events-none absolute inset-[13px] z-20" />
      <div aria-hidden className="wr-editorial-corner wr-editorial-corner-tl pointer-events-none absolute left-[20px] top-[20px] z-20" />
      <div aria-hidden className="wr-editorial-corner wr-editorial-corner-tr pointer-events-none absolute right-[20px] top-[20px] z-20" />
      <div aria-hidden className="wr-editorial-corner wr-editorial-corner-bl pointer-events-none absolute bottom-[20px] left-[20px] z-20" />
      <div aria-hidden className="wr-editorial-corner wr-editorial-corner-br pointer-events-none absolute bottom-[20px] right-[20px] z-20" />
      <div aria-hidden className="wr-editorial-index pointer-events-none absolute right-[35px] top-[88px] z-20">✳</div>
    </div>
  );
}

/** Convert an image resource into an embedded data URL so the SVG image
 * drawn to canvas contains no external resources that can taint the canvas. */
async function inlineWrappedResource(rawUrl: string): Promise<string> {
  const value = rawUrl.trim();
  if (!value || value.startsWith("data:") || value.startsWith("#")) return value;
  const url = new URL(value, document.baseURI);
  if (url.protocol !== "http:" && url.protocol !== "https:") return value;
  const response = await fetch(url.href, {
    mode: "cors",
    credentials: url.origin === window.location.origin ? "same-origin" : "omit",
  });
  if (!response.ok) {
    throw new Error(`A Wrapped image resource could not be embedded (HTTP ${response.status}). Check that the image is publicly accessible and allows cross-origin use.`);
  }
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("An image resource could not be prepared for download."));
    reader.onerror = () => reject(new Error("An image resource could not be read for download."));
    reader.readAsDataURL(blob);
  });
}

async function inlineWrappedCssUrls(value: string): Promise<string> {
  const matches = Array.from(value.matchAll(/url\((?:"([^"]*)"|'([^']*)'|([^)]*))\)/gi));
  if (!matches.length) return value;
  let result = value;
  for (const match of matches.reverse()) {
    const rawUrl = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    const embedded = await inlineWrappedResource(rawUrl);
    result = result.slice(0, match.index) + `url("${embedded}")` + result.slice(match.index! + match[0].length);
  }
  return result;
}

/** Export the exact rendered slide as a crisp, 3× PNG (1170×2160). */
async function captureWrappedCard(source: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  const clone = source.cloneNode(true) as HTMLElement;
  const copyComputedStyles = (from: Element, to: Element) => {
    const computed = window.getComputedStyle(from);
    let declarations = "";
    for (let i = 0; i < computed.length; i += 1) {
      const property = computed.item(i);
      declarations += `${property}:${computed.getPropertyValue(property)};`;
    }
    (to as HTMLElement).style.cssText = declarations;
    Array.from(from.children).forEach((child, index) => {
      const target = to.children.item(index);
      if (target) copyComputedStyles(child, target);
    });
    const styled = to as HTMLElement;
    styled.style.animation = "none";
    styled.style.transition = "none";
    if (styled.classList.contains("wr-editorial") || styled.classList.contains("wr-rise") || styled.classList.contains("wr-feed") || styled.classList.contains("wr-pop")) {
      styled.style.opacity = "1";
      styled.style.transform = "none";
    }
    if (styled.classList.contains("wr-drop")) {
      styled.style.opacity = "1";
      styled.style.transform = "rotate(-2deg)";
    }
    if (styled.classList.contains("wr-stamp")) {
      styled.style.opacity = "1";
      styled.style.transform = "rotate(-8deg)";
    }
    if (styled.classList.contains("wr-fan-a")) styled.style.transform = "rotate(9deg)";
    if (styled.classList.contains("wr-fan-b")) styled.style.transform = "rotate(-7deg)";
  };

  copyComputedStyles(source, clone);

  // The slide includes the site logo and may inherit CSS image URLs. When the
  // serialized SVG is drawn onto canvas, any external image resource can make
  // the canvas non-origin-clean and cause toBlob() to throw a security error.
  // Embed every image and computed CSS URL in the export-only clone.
  const sourceElements = [source, ...Array.from(source.querySelectorAll<HTMLElement>("*"))];
  const cloneElements = [clone, ...Array.from(clone.querySelectorAll<HTMLElement>("*"))];
  await Promise.all(sourceElements.map(async (element, index) => {
    const target = cloneElements[index];
    if (!target) return;
    const computed = window.getComputedStyle(element);
    for (let propertyIndex = 0; propertyIndex < computed.length; propertyIndex += 1) {
      const property = computed.item(propertyIndex);
      const value = computed.getPropertyValue(property);
      if (!value.includes("url(")) continue;
      target.style.setProperty(property, await inlineWrappedCssUrls(value), computed.getPropertyPriority(property));
    }
  }));

  const sourceImages = Array.from(source.querySelectorAll<HTMLImageElement>("img"));
  const cloneImages = Array.from(clone.querySelectorAll<HTMLImageElement>("img"));
  await Promise.all(sourceImages.map(async (image, index) => {
    const target = cloneImages[index];
    if (!target) return;
    if (typeof image.decode === "function") await image.decode();
    const imageUrl = image.currentSrc || image.src;
    if (imageUrl) target.src = await inlineWrappedResource(imageUrl);
    target.removeAttribute("srcset");
    target.removeAttribute("sizes");
  }));

  // Inline SVG image references as well as HTML images and CSS backgrounds.
  const sourceSvgImages = Array.from(source.querySelectorAll<SVGImageElement>("svg image"));
  const cloneSvgImages = Array.from(clone.querySelectorAll<SVGImageElement>("svg image"));
  await Promise.all(sourceSvgImages.map(async (image, index) => {
    const target = cloneSvgImages[index];
    if (!target) return;
    const href = image.getAttribute("href") || image.getAttributeNS("http://www.w3.org/1999/xlink", "href");
    if (!href) return;
    target.setAttribute("href", await inlineWrappedResource(href));
    target.removeAttributeNS("http://www.w3.org/1999/xlink", "href");
  }));

  clone.style.cssText += ";position:relative!important;inset:auto!important;width:390px!important;height:720px!important;min-width:390px!important;max-width:390px!important;overflow:hidden!important;transform:none!important;animation:none!important;";
  const texture = document.createElement("div");
  texture.setAttribute("aria-hidden", "true");
  texture.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:10;opacity:.13;background-image:radial-gradient(rgba(255,255,255,.48) .55px,transparent .7px);background-size:5px 5px;mix-blend-mode:soft-light;";
  clone.appendChild(texture);

  const markup = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" width="1170" height="2160" viewBox="0 0 390 720"><foreignObject x="0" y="0" width="390" height="720">${markup}</foreignObject></svg>`;
  const objectUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image();
    image.decoding = "sync";
    image.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("The card preview could not be rendered for download."));
    });
    const canvas = document.createElement("canvas");
    canvas.width = 1170;
    canvas.height = 2160;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("High-resolution image export is unavailable in this browser.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PNG export failed.")), "image/png");
    });
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}


function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Build a standards-compliant ZIP using STORE entries; no extra library or
 * repeated browser downloads are needed, so the user receives one file. */
async function createWrappedZip(files: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const encoder = new TextEncoder();
  const localParts: BlobPart[] = [];
  const centralParts: BlobPart[] = [];
  let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const put16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true);
  const put32 = (view: DataView, at: number, value: number) => view.setUint32(at, value, true);

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = new Uint8Array(await file.blob.arrayBuffer());
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    put32(lv, 0, 0x04034b50); put16(lv, 4, 20); put16(lv, 6, 0x0800);
    put16(lv, 8, 0); put16(lv, 10, dosTime); put16(lv, 12, dosDate);
    put32(lv, 14, crc); put32(lv, 18, data.length); put32(lv, 22, data.length);
    put16(lv, 26, name.length); put16(lv, 28, 0); local.set(name, 30);
    localParts.push(local, data);

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    put32(cv, 0, 0x02014b50); put16(cv, 4, 20); put16(cv, 6, 20);
    put16(cv, 8, 0x0800); put16(cv, 10, 0); put16(cv, 12, dosTime); put16(cv, 14, dosDate);
    put32(cv, 16, crc); put32(cv, 20, data.length); put32(cv, 24, data.length);
    put16(cv, 28, name.length); put16(cv, 30, 0); put16(cv, 32, 0);
    put16(cv, 34, 0); put16(cv, 36, 0); put32(cv, 38, 0); put32(cv, 42, offset);
    central.set(name, 46);
    centralParts.push(central);
    offset += local.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + (part as Uint8Array).length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  put32(ev, 0, 0x06054b50); put16(ev, 4, 0); put16(ev, 6, 0);
  put16(ev, 8, files.length); put16(ev, 10, files.length);
  put32(ev, 12, centralSize); put32(ev, 16, offset); put16(ev, 20, 0);
  return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
}


const buttonStyle = "flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-extrabold";

export function WrappedStories({
  slides,
  theme: initialTheme,
  year,
  logo,
  shareText,
  fileName,
  shareLine = "",
  ownerButton,
}: {
  slides: StorySlide[];
  theme: WrappedTheme;
  year: number;
  logo: ReactNode;
  shareText: string;
  fileName: string;
  shareLine?: string;
  ownerButton?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState({ current: 0, total: 0 });
  const cardStageRef = useRef<HTMLDivElement | null>(null);
  const visibleCardRef = useRef<HTMLDivElement | null>(null);
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    setTheme(initialTheme);
    let active = true;
    void (supabase as any).from("wrapped_themes").select("theme").eq("year", year).eq("status", "approved").maybeSingle().then((result: { data: { theme?: unknown } | null }) => {
      const data = result.data;
      if (active && data?.theme && typeof data.theme === "object") setTheme({ ...initialTheme, ...(data.theme as Partial<WrappedTheme>) });
    });
    return () => { active = false; };
  }, [initialTheme, year]);
  const audioContext = useRef<AudioContext | null>(null);
  const downAt = useRef(0);
  const last = slides.length - 1;
  const slide = slides[Math.min(index, last)]!;
  const toggleMusic = async () => {
    if (musicOn) {
      setMusicOn(false);
      return;
    }
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = audioContext.current ?? new AudioContextConstructor();
    audioContext.current = context;
    await context.resume();
    setMusicOn(true);
  };

  // A gentle, original ambient arpeggio made with Web Audio: no external track,
  // no autoplay, and no audio asset or third-party music dependency.
  useEffect(() => {
    if (!musicOn) return;
    const context = audioContext.current;
    if (!context) return;
    const progression = [196, 174.61, 220, 164.81];
    let chord = 0;
    const playChord = () => {
      const now = context.currentTime;
      const root = progression[chord % progression.length]!;
      [root, root * 1.25, root * 1.5, root * 2].forEach((frequency, note) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = note === 3 ? "sine" : "triangle";
        oscillator.frequency.setValueAtTime(frequency, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(note === 3 ? 0.012 : 0.018, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 2);
      });
      chord += 1;
    };
    playChord();
    const timer = window.setInterval(playChord, 2200);
    return () => window.clearInterval(timer);
  }, [musicOn]);

  useEffect(() => () => {
    void audioContext.current?.close();
    audioContext.current = null;
  }, []);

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

  const onLight = slide.kind === "stat" && slide.object !== "stack";

  const cardFileName = (cardIndex: number) => {
    const item = slides[cardIndex]!;
    const label = item.kind === "stat" ? item.object : item.kind;
    const title = item.kind === "intro" || item.kind === "stat" || item.kind === "monthly" || item.kind === "summary"
      ? item.title
      : item.kind === "persona" ? item.name : label;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36);
    return `${fileName.replace(/\.png$/i, "")}-${String(cardIndex + 1).padStart(2, "0")}-${slug || label}.png`;
  };

  const downloadCurrentCard = async () => {
    if (saving) return;
    const card = visibleCardRef.current?.querySelector<HTMLElement>(".wr-editorial");
    if (!card) return;
    setSaving(true);
    setSaveProgress({ current: 1, total: 1 });
    try {
      const png = await captureWrappedCard(card);
      downloadBlob(png, cardFileName(index));
    } catch (error) {
      console.error("Wrapped card export failed", error);
      window.alert(error instanceof Error ? error.message : "This card could not be exported. Please try again.");
    } finally {
      setSaving(false);
      setSaveProgress({ current: 0, total: 0 });
    }
  };

  const downloadAllCards = async () => {
    if (saving) return;
    const cards = cardStageRef.current?.querySelectorAll<HTMLElement>(".wr-editorial");
    if (!cards?.length || cards.length !== slides.length) {
      window.alert("The cards are still preparing. Please try again in a moment.");
      return;
    }
    setSaving(true);
    setSaveProgress({ current: 0, total: cards.length });
    try {
      const exported: Array<{ name: string; blob: Blob }> = [];
      for (let cardIndex = 0; cardIndex < cards.length; cardIndex += 1) {
        setSaveProgress({ current: cardIndex + 1, total: cards.length });
        const blob = await captureWrappedCard(cards[cardIndex]!);
        exported.push({ name: cardFileName(cardIndex), blob });
      }
      setSaveProgress({ current: cards.length, total: cards.length });
      const archive = await createWrappedZip(exported);
      downloadBlob(archive, `${fileName.replace(/\.png$/i, "")}-all-cards.zip`);
    } catch (error) {
      console.error("Wrapped ZIP export failed", error);
      window.alert(error instanceof Error ? error.message : "The Wrapped ZIP could not be created. Please try again.");
    } finally {
      setSaving(false);
      setSaveProgress({ current: 0, total: 0 });
    }
  };

  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: `${theme.brand} Wrapped`, text: `${shareText} ${shareLine}`.trim(), url });
      else {
        await navigator.clipboard.writeText(`${shareText} ${shareLine} ${url}`.trim());
        setCopied(true);
      }
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  return (
    <main className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-black">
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
        .wr-editorial,.wr-editorial *{scrollbar-width:none;-ms-overflow-style:none}
        .wr-editorial *::-webkit-scrollbar{display:none;width:0;height:0}
        .wr-editorial{isolation:isolate;animation:wr-editorial-in .72s cubic-bezier(.2,.75,.25,1) both}
        .wr-editorial:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:10;opacity:.13;background-image:radial-gradient(rgba(255,255,255,.48) .55px,transparent .7px);background-size:5px 5px;mix-blend-mode:soft-light}
        .wr-editorial-frame{border:1px solid rgba(255,255,255,.28);border-radius:2px;box-shadow:inset 0 0 0 5px rgba(255,255,255,.035)}
        .wr-origin-cover{border:1px solid rgba(255,255,255,.34);background:linear-gradient(155deg,rgba(255,255,255,.075),rgba(255,255,255,.015));box-shadow:inset 0 0 0 5px rgba(255,255,255,.025)}
        .wr-editorial-corner{width:19px;height:19px;border-color:rgba(255,255,255,.78);border-style:solid}
        .wr-editorial-corner-tl{border-width:1px 0 0 1px}.wr-editorial-corner-tr{border-width:1px 1px 0 0}.wr-editorial-corner-bl{border-width:0 0 1px 1px}.wr-editorial-corner-br{border-width:0 1px 1px 0}
        .wr-header-brand-dark{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.72)}.wr-header-brand-light{color:#111827;text-shadow:0 1px 2px rgba(255,255,255,.8)}.wr-header-brand-dark img{filter:brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0,0,0,.55))}.wr-header-brand-light img{filter:brightness(0) saturate(100%) drop-shadow(0 1px 1px rgba(255,255,255,.65))}.wr-header-brand .wr-header-edition{color:inherit;opacity:.82}.wr-editorial-index{font:italic 18px/1 Georgia,serif;color:rgba(255,255,255,.7)}
        .wr-editorial h1{font-family:Georgia,'Times New Roman',serif;font-weight:600;letter-spacing:-.045em}
        .wr-editorial p{ text-wrap:pretty }
        .wr-editorial [class*="shadow"]{filter:drop-shadow(0 12px 18px rgba(0,0,0,.12))}
        .wr-editorial [class*="border-dashed"]{border-image:linear-gradient(90deg,transparent,rgba(20,18,24,.25),transparent) 1}
        .wr-editorial[data-slide-kind="intro"] .wr-editorial-frame{border-color:rgba(255,255,255,.4)}
        .wr-editorial[data-slide-kind="persona"] .wr-editorial-frame{border-color:rgba(20,18,24,.42)}
        .wr-editorial[data-slide-kind="summary"] .wr-editorial-frame{border-color:rgba(20,18,24,.42)}
        .wr-editorial[data-slide-kind="summary"] .wr-editorial-index,.wr-editorial[data-slide-kind="persona"] .wr-editorial-index{color:rgba(20,18,24,.5)}
        .wr-editorial [class*="text-["]{text-wrap:pretty}
        @keyframes wr-editorial-in{from{opacity:0;transform:translateY(16px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
        @media(prefers-reduced-motion:reduce){.wr-editorial{animation:none}.wr-rise,.wr-drop,.wr-pop,.wr-feed,.wr-stamp{animation:none}}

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
          <div key={index} ref={visibleCardRef} aria-live="polite" className="absolute inset-0">
            <Slide slide={slide} theme={theme} year={year} />
          </div>

          <div className={`absolute inset-x-4 top-3 flex gap-1.5 ${onLight ? "text-neutral-900" : "text-white"}`}>
            {slides.map((_, i) => (
              <span key={i} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/20 shadow-sm">
                <span className="absolute inset-0 bg-current opacity-30" />
                <span className="absolute inset-y-0 left-0 rounded-full bg-current shadow-[0_0_8px_currentColor]" style={{ width: `${i < index || (i === index && index === last) ? 100 : i === index ? progress : 0}%` }} />
              </span>
            ))}
          </div>
          <div className="absolute inset-x-4 top-7 flex items-center justify-between">
            <div className={`wr-header-brand flex items-center gap-2 px-2 py-1 drop-shadow-sm ${onLight ? "wr-header-brand-light" : "wr-header-brand-dark"}`}>{logo}{theme.edition && <span className="hidden text-[9px] font-bold uppercase tracking-[.18em] sm:inline">{theme.edition}</span>}</div>
            <div className="flex items-center gap-2">
              {ownerButton}
              <button
                type="button"
                onClick={() => void downloadCurrentCard()}
                disabled={saving}
                aria-label={saving ? "Preparing Wrapped card download" : "Download this Wrapped card in high resolution"}
                title={saving ? "Preparing download" : "Download this card"}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/35 bg-black/25 text-white shadow-lg backdrop-blur-md disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void toggleMusic()}
                aria-label={musicOn ? "Turn Wrapped music off" : "Turn Wrapped music on"}
                aria-pressed={musicOn}
                title={musicOn ? "Music on" : "Music off"}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/35 bg-black/25 px-3 text-xs font-semibold text-white shadow-lg backdrop-blur-md"
              >
                {musicOn ? <Music2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                {musicOn ? "Music On" : "Music Off"}
              </button>
              <a href="/" aria-label="Close Wrapped" className="grid h-9 w-9 place-items-center rounded-full border border-white/35 bg-black/25 text-white shadow-lg backdrop-blur-md">
                <X className="h-5 w-5" />
              </a>
            </div>
          </div>

          {slide.kind === "summary" ? (
            <div className="absolute inset-x-5 bottom-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={share} disabled={saving} className={`${buttonStyle} bg-white text-neutral-900 disabled:opacity-60`}>
                <Share2 className="h-4 w-4" /> {copied ? "Copied" : "Share"}
              </button>
              <button type="button" onClick={() => void downloadCurrentCard()} disabled={saving} className={buttonStyle} style={{ background: theme.pale, color: theme.deep }}>
                <Download className="h-4 w-4" /> Save card
              </button>
              <button type="button" onClick={() => void downloadAllCards()} disabled={saving} className={`${buttonStyle} disabled:opacity-60`} style={{ background: theme.accent, color: "#fff" }}>
                <Download className="h-4 w-4" /> {saving ? `Saving ${saveProgress.current}/${saveProgress.total}` : "Save all cards"}
              </button>
              <button type="button" onClick={() => go(0)} aria-label="Replay" className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/60 text-sm font-extrabold text-white">
                <RotateCcw className="h-4 w-4" /> Replay
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => go(index + 1)}
              className={`absolute inset-x-0 bottom-5 mx-auto w-40 rounded-full py-2 text-sm font-bold ${onLight ? "text-neutral-900" : "text-white"}`}
            >
              {index === 0 ? "Tap to start" : "Tap to continue"}
            </button>
          )}
        </section>
      </div>
      <div
        ref={cardStageRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0"
        style={{ width: WIDTH, height: HEIGHT, fontFamily: theme.font }}
      >
        {slides.map((item, cardIndex) => (
          <div key={cardIndex} style={{ position: "relative", width: WIDTH, height: HEIGHT, overflow: "hidden" }}>
            <Slide slide={item} theme={theme} year={year} />
          </div>
        ))}
      </div>
    </main>
  );
}
