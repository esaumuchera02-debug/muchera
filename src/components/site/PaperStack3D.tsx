import type { CSSProperties } from "react";
import { Box3D, GroundShadow } from "@/components/site/box3d";
import { GRAIN, useOrbit } from "@/components/site/box3d-utils";

type PaperStack3DProps = {
  sheets: number;
  paper: "white80" | "cream80" | "white100" | "glossy150";
  colour: "bw" | "colour";
  binding: "none" | "tape" | "thread" | "spiral";
  size: "A4" | "A3";
  artwork?: { url: string; name: string; type: string } | null | undefined;
};

const DEFAULT_YAW = 30;
const PITCH = -17;
const W = 104; // A4 and A3 share the same 1 : √2 proportion
const H = 147;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const tones = {
  white80: ["#f6f5ef", "#d6d5cd"],
  white100: ["#f8f8f4", "#d9d8d1"],
  cream80: ["#efe4c6", "#d8c9a4"],
  glossy150: ["#fafbfc", "#cfd3d8"],
} as const;

export function PaperStack3D({ sheets, paper, colour, binding, size, artwork }: PaperStack3DProps) {
  const { yaw, pitch, dragging, bind } = useOrbit(DEFAULT_YAW, PITCH);
  const [edge, edgeDark] = tones[paper];
  // Real stacks are far too thick to draw to scale, so thickness grows with the square root of the sheet count and is capped.
  const D = clamp(9 * Math.pow(Math.max(sheets, 1) / 200, 0.45), 3, 42);
  const loose = binding === "none";
  const lines = (direction: "90deg" | "180deg"): CSSProperties => ({
    background: `repeating-linear-gradient(${direction}, ${edge} 0, ${edge} 0.9px, ${edgeDark} 0.9px, ${edgeDark} 1.5px)`,
  });
  const gloss = paper === "glossy150";
  const rings =
    binding === "spiral" ? Array.from({ length: 16 }, (_, i) => -H / 2 + 9 + i * 8.6) : [];
  const sheen = 50 + (yaw - DEFAULT_YAW) * 1.1;
  const isImage = artwork?.type.startsWith("image/") === true;

  const printed = (
    <>
      {isImage && artwork ? (
        <img
          src={artwork.url}
          alt=""
          style={{
            position: "absolute",
            inset: 8,
            width: "calc(100% - 16px)",
            height: "calc(100% - 16px)",
            objectFit: "contain",
          }}
        />
      ) : (
        <div style={{ position: "absolute", inset: 0, padding: 13 }}>
          <div
            style={{
              height: 8,
              width: "72%",
              borderRadius: 2,
              background:
                colour === "colour" ? "linear-gradient(90deg,#0ea5e9,#d946ef,#fbbf24)" : "#262626",
            }}
          />
          <div
            style={{
              marginTop: 9,
              height: 3.5,
              width: "48%",
              borderRadius: 2,
              background: "#bdbdbd",
            }}
          />
          <div
            style={{
              marginTop: 4,
              height: 3.5,
              width: "78%",
              borderRadius: 2,
              background: "#d4d4d4",
            }}
          />
          <div style={{ marginTop: 11, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
            <div
              style={{
                height: 30,
                borderRadius: 2,
                background: colour === "colour" ? "#bae6fd" : "#e4e4e4",
              }}
            />
            <div
              style={{
                height: 30,
                borderRadius: 2,
                background: colour === "colour" ? "#fde68a" : "#ececec",
              }}
            />
          </div>
          <div style={{ marginTop: 12, display: "grid", gap: 5 }}>
            {[92, 88, 68, 90, 54, 80, 62].map((width, index) => (
              <div
                key={index}
                style={{ height: 2, width: `${width}%`, borderRadius: 2, background: "#c8c8c8" }}
              />
            ))}
          </div>
          <span
            style={{
              position: "absolute",
              right: 8,
              bottom: 7,
              fontSize: 7,
              fontWeight: 700,
              color: "#737373",
            }}
          >
            {size}
          </span>
        </div>
      )}
      <span
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: GRAIN,
          opacity: gloss ? 0.04 : 0.07,
        }}
      />
      <span
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(112deg, transparent 30%, rgba(255,255,255,.7) 47%, transparent 63%)",
          backgroundSize: "260% 100%",
          backgroundPosition: `${clamp(sheen, 0, 100)}% 0`,
          opacity: gloss ? 0.4 : 0.08,
        }}
      />
    </>
  );

  return (
    <div
      role="group"
      tabIndex={0}
      aria-roledescription="3D preview"
      aria-label={`Stack of ${sheets.toLocaleString("en-KE")} ${size} sheets. Drag or use the arrow keys to rotate.`}
      {...bind}
      className={`absolute left-1/2 top-1/2 origin-center -translate-x-1/2 -translate-y-1/2 scale-[.36] select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-service-accent sm:scale-100 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      style={{
        ...bind.style,
        width: 230,
        height: 230,
        perspective: 1000,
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
        <Box3D
          w={W}
          h={H}
          d={D}
          yaw={yaw}
          pitch={pitch}
          faces={{
            front: { style: { background: edge } },
            back: { style: { background: edge } },
            right: {
              style: lines("90deg"),
              children: (
                <span
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(90deg, rgba(0,0,0,.12), transparent 30%, transparent 70%, rgba(0,0,0,.08))",
                  }}
                />
              ),
            },
            top: { style: lines("180deg") },
            left: { style: lines("90deg") },
          }}
        />
        {/* Top sheet: loose sheets sit a little off square */}
        <Box3D
          w={W}
          h={H}
          d={0.7}
          z={D / 2 + 0.35}
          rz={loose ? -0.8 : 0}
          x={loose ? 0.8 : 0}
          y={loose ? 0.5 : 0}
          yaw={yaw}
          pitch={pitch}
          faces={{
            front: {
              style: {
                background: gloss
                  ? "linear-gradient(135deg,#fff 0%,#f8fafc 58%,#e0f2fe 100%)"
                  : edge,
                boxShadow: "0 0 0 .5px rgba(0,0,0,.18)",
              },
              children: printed,
            },
            top: { style: { background: edgeDark } },
            right: { style: { background: edgeDark } },
            left: { style: { background: edgeDark } },
          }}
        />
        {binding === "tape" && (
          <Box3D
            w={9}
            h={H + 1}
            d={D + 3}
            x={-W / 2 + 3.5}
            yaw={yaw}
            pitch={pitch}
            faces={{
              front: {
                style: { background: "linear-gradient(90deg,#1f2933,#3b4754 60%,#2a343f)" },
                children: (
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundImage: GRAIN,
                      opacity: 0.35,
                    }}
                  />
                ),
              },
              left: {
                style: { background: "linear-gradient(90deg,#161d24,#2a343f)" },
                children: (
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundImage: GRAIN,
                      opacity: 0.35,
                    }}
                  />
                ),
              },
              top: { style: { background: "#26303a" } },
              back: { style: { background: "#26303a" } },
            }}
          />
        )}
        {binding === "thread" && (
          <Box3D
            w={1}
            h={H - 14}
            d={0.2}
            x={-W / 2 + 8}
            z={D / 2 + 0.8}
            yaw={yaw}
            pitch={pitch}
            faces={{
              front: {
                style: {
                  background: "repeating-linear-gradient(180deg,#8a5a2b 0 5px,transparent 5px 9px)",
                },
                flat: true,
              },
            }}
          />
        )}
        {rings.map((y) => (
          <div
            key={y}
            className="book3d-part"
            style={{
              position: "absolute",
              left: -7.5,
              top: -(D + 8) / 2,
              width: 15,
              height: D + 8,
              boxSizing: "border-box",
              border: "1.8px solid #b9bfc7",
              borderRadius: "50%",
              boxShadow: "0 0 1px rgba(0,0,0,.55)",
              transform: `translate3d(${-W / 2 + 1}px, ${y}px, 0) rotateX(90deg)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
