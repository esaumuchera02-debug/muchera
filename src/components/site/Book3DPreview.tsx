import { useEffect, useState } from "react";

type Book3DPreviewProps = {
  size: string;
  width: number;
  height: number;
  pages: number;
  paper: string;
  binding: string;
  colour: string;
  coverFile: File | null;
};

const paperTone = (paper: string) => paper.includes("Cream") ? "#f6eedb" : paper.includes("Gloss") ? "#fdfdfd" : "#fff";

export function Book3DPreview({ size, width, height, pages, paper, binding, colour, coverFile }: Book3DPreviewProps) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!coverFile || !coverFile.type.startsWith("image/")) { setCoverUrl(null); return; }
    const url = URL.createObjectURL(coverFile);
    setCoverUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const sheetCaliper = paper.includes("Gloss") ? 0.18 : paper.includes("Heavy") ? 0.13 : 0.10;
  const spineMm = Math.max(0.5, (pages / 2) * sheetCaliper + (binding.includes("Hardcover") ? 2.5 : 0));
  const ratio = width > 0 && height > 0 ? Math.max(0.55, Math.min(1.25, width / height)) : 0.705;
  const coverWidth = Math.round(176 * ratio / 0.705);
  const bookWidth = Math.min(218, Math.max(126, coverWidth));
  const spineWidth = Math.max(5, Math.min(25, spineMm * 1.35));
  // The visible side of the book is the page block, so its depth follows the spine thickness (page count, paper, binding).
  const edgeDepth = Math.max(7, Math.round(spineWidth));
  const isWire = binding.includes("Wire-O");
  const isSaddle = binding.includes("Saddle");
  const isHard = binding.includes("Hardcover");
  const edge = paperTone(paper);
  const bookLabel = coverFile ? coverFile.name : "Your book title";

  return <section aria-label="Live 3D book preview" className="rounded-xl border border-line bg-paper-2 p-3 sm:p-4">
    <div className="flex items-center justify-between gap-2">
      <div><p className="text-sm font-semibold">Live 3D preview</p><p className="text-[11px] text-muted-foreground">Updates with your specifications</p></div>
      <span className="rounded-full border border-line bg-paper px-2 py-1 text-[10px] font-semibold">{spineMm.toFixed(1)} mm spine</span>
    </div>
    <div className="relative mx-auto my-3 flex h-[150px] w-full items-center justify-center overflow-hidden sm:h-[210px]">
      {/* The drop-shadow filter must sit on this wrapper, not on the preserve-3d element below: any filter flattens the 3D faces. */}
      <div className="origin-center scale-[.72] sm:scale-100" style={{ perspective: "900px", width: bookWidth + spineWidth + 26, height: 184, position: "relative", filter: "drop-shadow(12px 18px 12px rgba(0,0,0,.24))", flexShrink: 0 }}>
        <div style={{ position: "absolute", inset: "10px 0 0 12px", transformStyle: "preserve-3d", transform: "rotateY(-27deg) rotateX(5deg)", transition: "transform 450ms ease, width 350ms ease", width: bookWidth + spineWidth, height: 164 }}>
          <div style={{ position: "absolute", left: spineWidth, top: 0, width: bookWidth, height: 164, background: coverUrl ? `linear-gradient(rgba(0,0,0,.08),rgba(0,0,0,.2)), url("${coverUrl}") center/cover` : "linear-gradient(145deg,#292929,#090909 70%)", border: "1px solid #555", borderRadius: "2px 5px 5px 2px", transform: "translateZ(2px)", transition: "width 350ms cubic-bezier(.22,1,.36,1), left 350ms cubic-bezier(.22,1,.36,1)", overflow: "hidden", color: "white", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 12, boxShadow: "inset 0 0 24px rgba(255,255,255,.08)" }}>
            {!coverUrl && <><span style={{ fontSize: 9, letterSpacing: "2px", opacity: .82 }}>MUCHERA ORIGIN</span><span style={{ marginTop: 20, fontSize: 15, fontWeight: 700, lineHeight: 1.2 }}>{coverFile ? "CUSTOM COVER" : "YOUR BOOK TITLE"}</span><span style={{ marginTop: 12, fontSize: 8, opacity: .7 }}>{size} · {pages} PAGES</span><span style={{ position: "absolute", bottom: 12, fontSize: 7, letterSpacing: "1.5px", opacity: .65 }}>PRINTED WITH PURPOSE</span></>}
          </div>
          <div style={{ position: "absolute", left: 0, top: 0, width: spineWidth, height: 164, background: "linear-gradient(90deg,#050505,#303030 50%,#111)", transform: "rotateY(-90deg)", transition: "width 350ms cubic-bezier(.22,1,.36,1)", transformOrigin: "right center", border: "1px solid #555", display: "flex", alignItems: "center", justifyContent: "center", color: "#eee", fontSize: 7, letterSpacing: "1px", writingMode: "vertical-rl" }}>{isWire ? "WIRE-O" : "MUCHERA ORIGIN"}</div>
          <div style={{ position: "absolute", left: spineWidth + 3, top: 3, width: bookWidth - 1, height: 164, background: `repeating-linear-gradient(0deg, ${edge}, ${edge} 2px, #d8d8d8 2.5px, ${edge} 3px)`, transform: `translateZ(${2 - edgeDepth}px) translateY(-5px)`, transition: "transform 350ms cubic-bezier(.22,1,.36,1), width 350ms cubic-bezier(.22,1,.36,1)", border: "1px solid #ddd" }} />
          <div style={{ position: "absolute", left: spineWidth + bookWidth - 1, top: 0, width: edgeDepth, height: 164, background: `linear-gradient(90deg,${edge},#d2d2d2,${edge})`, transform: "rotateY(90deg)", transformOrigin: "left center", transition: "width 350ms cubic-bezier(.22,1,.36,1)" }} />
          <div style={{ position: "absolute", left: spineWidth, top: 2 - edgeDepth, width: bookWidth, height: edgeDepth, background: edge, transform: "rotateX(90deg)", transformOrigin: "bottom center" }} />
          {isHard && <div style={{ position: "absolute", inset: -4, border: "3px solid #171717", transform: "translateZ(-1px)", pointerEvents: "none" }} />}
          {isSaddle && <div style={{ position: "absolute", left: 0, top: 0, height: 164, width: 4, background: "#aaa", transform: "translateZ(4px)" }} />}
          {isWire && <div style={{ position: "absolute", left: -7, top: 5, height: 154, width: 9, background: "repeating-linear-gradient(180deg,transparent 0 8px,#aeb4bb 8px 10px,transparent 10px 14px)", transform: "translateZ(8px)" }} />}
        </div>
      </div>
    </div>
    <div className="hidden grid-cols-2 gap-x-3 gap-y-1 border-t border-line pt-3 text-[11px] sm:grid">
      <span className="text-muted-foreground">{size} · {width.toFixed(1)} × {height.toFixed(1)} cm</span><span className="text-right font-medium">{pages} pages</span>
      <span className="text-muted-foreground">{paper.replace(" Paper", "")}</span><span className="text-right font-medium">{colour} interior</span>
      <span className="text-muted-foreground">{binding.split(" (")[0]}</span><span className="text-right font-medium">{spineMm.toFixed(1)} mm</span>
    </div>
    {isSaddle && <p className="mt-2 text-[10px] text-muted-foreground">Saddle-stitched fold preview · actual thickness varies by stock and finishing.</p>}
    {coverFile && <p className="mt-2 truncate text-[10px] text-muted-foreground" title={bookLabel}>Cover file: {bookLabel}</p>}
  </section>;
}
