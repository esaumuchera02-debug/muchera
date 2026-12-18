import { useEffect, useState, type CSSProperties } from "react";
import { Box3D, GroundShadow } from "@/components/site/box3d";
import { GRAIN, useOrbit } from "@/components/site/box3d-utils";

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

const DEFAULT_YAW = 36;
const PITCH = -17;
const MAX_DIM = 168; // longest edge of the book in px
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const paperTone = (paper: string) =>
  paper.includes("Cream") ? "#efe4c6" : paper.includes("Gloss") ? "#f9fafb" : "#f6f5ef";

export function Book3DPreview({
  size,
  width,
  height,
  pages,
  paper,
  binding,
  colour,
  coverFile,
}: Book3DPreviewProps) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!coverFile || !coverFile.type.startsWith("image/")) {
      setCoverUrl(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);
  const { yaw, pitch, dragging, bind } = useOrbit(DEFAULT_YAW, PITCH);

  // Specification (unchanged): the spine estimate is shown to customers, so the drawn thickness follows the same number.
  const sheetCaliper = paper.includes("Gloss") ? 0.18 : paper.includes("Heavy") ? 0.13 : 0.1;
  const spineMm = Math.max(
    0.5,
    (pages / 2) * sheetCaliper + (binding.includes("Hardcover") ? 2.5 : 0),
  );
  const isWire = binding.includes("Wire-O");
  const isSaddle = binding.includes("Saddle");
  const isHard = binding.includes("Hardcover");

  // Geometry: true trim-size proportions, and thickness at the same scale as the height.
  const ratio = width > 0 && height > 0 ? clamp(width / height, 0.4, 1.6) : 0.705;
  const H = ratio >= 1 ? MAX_DIM / ratio : MAX_DIM;
  const W = ratio >= 1 ? MAX_DIM : MAX_DIM * ratio;
  const pxPerMm = H / ((height > 0 ? height : 21) * 10);
  // Thickness is drawn 1.45x true scale: at 1:1 a 6 mm paperback is under 5 px and its spine and page edge disappear.
  const D = clamp(spineMm * pxPerMm * 1.45, 6, 48);
  const boardT = isHard ? clamp(2.5 * pxPerMm, 1.6, 3.2) : 0.9;
  const blockD = Math.max(1.5, D - 2 * boardT);
  const squares = isHard ? clamp(3 * pxPerMm, 2, 4) : 0; // boards overhang the page block on a hardcover
  const blockW = isHard ? W - squares - 1 : W - 0.5;
  const blockH = isHard ? H - 2 * squares : H - 0.5;
  const blockX = -W / 2 + blockW / 2 + (isHard ? 1 : 0.25);
  const k = W / 118; // type scale relative to an A5 cover
  const edge = paperTone(paper);
  const edgeDark = paper.includes("Cream") ? "#d9cba6" : "#d4d3cb";
  const boardEdge = coverUrl ? "#2c2f33" : "#121416";
  const dim = (style: CSSProperties): CSSProperties => ({ position: "absolute", ...style });
  const pageLines = (direction: "90deg" | "180deg"): CSSProperties => ({
    background: `repeating-linear-gradient(${direction}, ${edge} 0, ${edge} 1.1px, ${edgeDark} 1.1px, ${edgeDark} 1.6px)`,
  });
  const curve: CSSProperties = {
    background:
      "linear-gradient(90deg, rgba(0,0,0,.16), transparent 28%, transparent 72%, rgba(0,0,0,.1))",
  };
  const sheen = 50 + (yaw - DEFAULT_YAW) * 1.1;

  const frontArt: CSSProperties = coverUrl
    ? {
        background: `linear-gradient(rgba(0,0,0,.05), rgba(0,0,0,.16)), url("${coverUrl}") center/cover`,
      }
    : { background: "radial-gradient(120% 90% at 20% 0%, #353b41, #15181b 55%, #0a0b0d)" };
  const coverTitle = coverFile ? "CUSTOM COVER" : "YOUR BOOK TITLE";
  const rings = isWire
    ? Array.from(
        { length: Math.max(6, Math.floor((H - 12) / 8.5)) },
        (_, i) => -H / 2 + 8 + i * 8.5,
      )
    : [];
  const spineLabel = D >= 9 && !isWire;
  const summary = `${size} book, ${pages} pages, ${binding.split(" (")[0]}, ${spineMm.toFixed(1)} mm spine. Drag or use the arrow keys to rotate.`;

  return (
    <section
      aria-label="Live 3D book preview"
      className="rounded-xl border border-line bg-paper-2 p-3 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Live 3D preview</p>
          <p className="text-[11px] text-muted-foreground">
            Drag to rotate · updates with your specs
          </p>
        </div>
        <span className="rounded-full border border-line bg-paper px-2 py-1 text-[10px] font-semibold">
          {spineMm.toFixed(1)} mm spine
        </span>
      </div>
      <div
        className="relative mx-auto my-3 flex h-[170px] w-full items-center justify-center overflow-hidden rounded-lg sm:h-[230px]"
        style={{
          background:
            "radial-gradient(80% 70% at 50% 38%, color-mix(in oklab, var(--paper) 100%, transparent), color-mix(in oklab, var(--paper-2) 82%, var(--ink) 6%))",
        }}
      >
        <div className="origin-center scale-[.78] sm:scale-100" style={{ flexShrink: 0 }}>
          <div
            role="group"
            tabIndex={0}
            aria-roledescription="3D preview"
            aria-label={summary}
            {...bind}
            className={`relative select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-service-accent ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
            style={{
              ...bind.style,
              width: 276,
              height: 232,
              perspective: 1100,
              perspectiveOrigin: "50% 40%",
            }}
          >
            <GroundShadow
              width={W}
              depth={D}
              yaw={yaw}
              pitch={pitch}
              originTop="46%"
              bottom={(H / 2) * Math.cos((pitch * Math.PI) / 180) - 4}
            />
            <div
              aria-hidden="true"
              className={`book3d-world ${dragging ? "is-dragging" : ""}`}
              style={{
                position: "absolute",
                left: "50%",
                top: "46%",
                width: 0,
                height: 0,
                transformStyle: "preserve-3d",
                transform: `rotateX(${pitch}deg) rotateY(${yaw}deg)`,
              }}
            >
              {/* Back board */}
              <Box3D
                w={W}
                h={H}
                d={boardT}
                z={-(D / 2 - boardT / 2)}
                yaw={yaw}
                pitch={pitch}
                faces={{
                  back: {
                    style: {
                      background: coverUrl
                        ? `linear-gradient(rgba(0,0,0,.6), rgba(0,0,0,.6)), url("${coverUrl}") center/cover`
                        : "linear-gradient(160deg,#1b1e21,#0b0c0e)",
                      borderRadius: "3px 1px 1px 3px",
                    },
                    children: (
                      <>
                        <span style={dim({ inset: 0, backgroundImage: GRAIN, opacity: 0.25 })} />
                        <span
                          style={dim({
                            right: 10 * k,
                            bottom: 10 * k,
                            width: 34 * k,
                            height: 20 * k,
                            background:
                              "repeating-linear-gradient(90deg,#111 0 1px,#fff 1px 2.3px)",
                            borderRadius: 1,
                            boxShadow: "0 0 0 3px #fff",
                          })}
                        />
                      </>
                    ),
                  },
                  front: { style: { background: "#e8e2d0" } },
                  left: { style: { background: boardEdge } },
                  right: { style: { background: boardEdge } },
                  top: { style: { background: boardEdge } },
                }}
              />
              {/* Page block */}
              <Box3D
                w={blockW}
                h={blockH}
                d={blockD}
                x={blockX}
                yaw={yaw}
                pitch={pitch}
                faces={{
                  right: {
                    style: pageLines("90deg"),
                    children: <span style={dim({ inset: 0, ...curve })} />,
                  },
                  top: { style: pageLines("180deg") },
                  left: { style: pageLines("90deg") },
                }}
              />
              {/* Spine */}
              {!isWire && (
                <Box3D
                  w={1}
                  h={H}
                  d={D}
                  x={-W / 2 + 0.5}
                  yaw={yaw}
                  pitch={pitch}
                  faces={{
                    left: {
                      style: {
                        background: isHard
                          ? "linear-gradient(90deg,#07080a 0%,#2a2f34 36%,#3b4147 52%,#14171a 100%)"
                          : "linear-gradient(90deg,#1c1f23,#0e1012)",
                      },
                      children: (
                        <>
                          <span style={dim({ inset: 0, backgroundImage: GRAIN, opacity: 0.25 })} />
                          {spineLabel && (
                            <span
                              style={dim({
                                inset: 0,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "rgba(255,255,255,.78)",
                                fontSize: clamp(D * 0.5, 5, 9),
                                letterSpacing: ".18em",
                                writingMode: "vertical-rl",
                                whiteSpace: "nowrap",
                              })}
                            >
                              MUCHERA ORIGIN
                            </span>
                          )}
                          {isSaddle &&
                            [0.27, 0.73].map((at) => (
                              <span
                                key={at}
                                style={dim({
                                  left: "12%",
                                  right: "12%",
                                  top: `${at * 100}%`,
                                  height: 2.4,
                                  background: "linear-gradient(#e4e7ea,#8d949b)",
                                  borderRadius: 1,
                                })}
                              />
                            ))}
                        </>
                      ),
                    },
                  }}
                />
              )}
              {/* Front board */}
              <Box3D
                w={W}
                h={H}
                d={boardT}
                z={D / 2 - boardT / 2}
                yaw={yaw}
                pitch={pitch}
                faces={{
                  front: {
                    style: { ...frontArt, borderRadius: "3px 1px 1px 3px" },
                    children: (
                      <>
                        {!coverUrl && (
                          <div
                            style={dim({
                              inset: 0,
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              textAlign: "center",
                              color: "white",
                              padding: 12 * k,
                            })}
                          >
                            <span
                              style={{ fontSize: 8.5 * k, letterSpacing: "0.26em", opacity: 0.85 }}
                            >
                              MUCHERA ORIGIN
                            </span>
                            <span
                              style={{
                                marginTop: 14 * k,
                                width: 22 * k,
                                height: 1,
                                background: "rgba(255,255,255,.55)",
                              }}
                            />
                            <span
                              style={{
                                marginTop: 14 * k,
                                fontSize: 14.5 * k,
                                fontWeight: 700,
                                lineHeight: 1.18,
                                letterSpacing: ".02em",
                              }}
                            >
                              {coverTitle}
                            </span>
                            <span style={{ marginTop: 10 * k, fontSize: 7.5 * k, opacity: 0.7 }}>
                              {size} · {pages} pages
                            </span>
                            <span
                              style={dim({
                                bottom: 11 * k,
                                left: 0,
                                right: 0,
                                textAlign: "center",
                                fontSize: 6 * k,
                                letterSpacing: "0.14em",
                                opacity: 0.6,
                                whiteSpace: "nowrap",
                              })}
                            >
                              PRINTED WITH PURPOSE
                            </span>
                          </div>
                        )}
                        <span style={dim({ inset: 0, backgroundImage: GRAIN, opacity: 0.3 })} />
                        <span
                          style={dim({
                            top: 0,
                            bottom: 0,
                            left: 0,
                            width: 15,
                            background: isHard
                              ? "linear-gradient(90deg,transparent 0 5px,rgba(0,0,0,.4) 6px,rgba(255,255,255,.14) 8.5px,transparent 13px)"
                              : "linear-gradient(90deg,transparent 0 7px,rgba(0,0,0,.22) 8px,rgba(255,255,255,.1) 10px,transparent 14px)",
                          })}
                        />
                        <span
                          style={dim({
                            inset: 0,
                            backgroundImage:
                              "linear-gradient(112deg, transparent 30%, rgba(255,255,255,.55) 47%, transparent 63%)",
                            backgroundSize: "260% 100%",
                            backgroundPosition: `${clamp(sheen, 0, 100)}% 0`,
                            opacity: isHard || paper.includes("Gloss") ? 0.3 : 0.13,
                          })}
                        />
                        <span
                          style={dim({
                            inset: 0,
                            boxShadow:
                              "inset 0 0 0 1px rgba(255,255,255,.08), inset 0 0 22px rgba(0,0,0,.28)",
                          })}
                        />
                      </>
                    ),
                  },
                  back: { style: { background: "#e8e2d0" } },
                  left: { style: { background: boardEdge } },
                  right: { style: { background: isHard ? boardEdge : "#ecebe4" } },
                  top: { style: { background: isHard ? boardEdge : "#ecebe4" } },
                }}
              />
              {/* Wire-O coils */}
              {rings.map((y) => (
                <div
                  key={y}
                  className="book3d-part"
                  style={{
                    position: "absolute",
                    left: -7,
                    top: -(D + 6) / 2,
                    width: 14,
                    height: D + 6,
                    boxSizing: "border-box",
                    border: "1.7px solid #c4c9cf",
                    borderRadius: "50%",
                    boxShadow: "0 0 1px rgba(0,0,0,.55), inset 0 0 1px rgba(0,0,0,.4)",
                    transform: `translate3d(${-W / 2 + 2}px, ${y}px, 0) rotateX(90deg)`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="hidden grid-cols-2 gap-x-3 gap-y-1 border-t border-line pt-3 text-[11px] sm:grid">
        <span className="text-muted-foreground">
          {size} · {width.toFixed(1)} × {height.toFixed(1)} cm
        </span>
        <span className="text-right font-medium">{pages} pages</span>
        <span className="text-muted-foreground">{paper.replace(" Paper", "")}</span>
        <span className="text-right font-medium">{colour} interior</span>
        <span className="text-muted-foreground">{binding.split(" (")[0]}</span>
        <span className="text-right font-medium">{spineMm.toFixed(1)} mm</span>
      </div>
      {isSaddle && (
        <p className="mt-2 text-[10px] text-muted-foreground">
          Saddle-stitched fold preview · actual thickness varies by stock and finishing.
        </p>
      )}
      {coverFile && (
        <p className="mt-2 truncate text-[10px] text-muted-foreground" title={coverFile.name}>
          Cover file: {coverFile.name}
          {coverFile.type.startsWith("image/") ? "" : " · PDF covers are not previewed"}
        </p>
      )}
    </section>
  );
}
