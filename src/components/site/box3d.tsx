import type { CSSProperties, ReactNode } from "react";
import { faceBrightness, type FaceName } from "@/components/site/box3d-utils";

/**
 * Small CSS-3D building blocks shared by the book and paper-stack previews (helpers live in box3d-utils.ts).
 *
 * Rules that keep the render solid:
 * - Never put `filter`, `opacity < 1` or `mix-blend-mode` on an element that has `transform-style: preserve-3d`
 *   (or on one of its ancestors inside the scene): they force the children flat.
 * - Shading is baked into each face as an overlay computed from the face normal and the current rotation, so lighting
 *   stays correct while the object is dragged.
 */

export type { FaceName };
export type FaceSpec = { style?: CSSProperties; children?: ReactNode; flat?: boolean };
const rad = (deg: number) => (deg * Math.PI) / 180;

const placement = (face: FaceName, w: number, h: number, d: number) =>
  ({
    front: `translateZ(${d / 2}px)`,
    back: `rotateY(180deg) translateZ(${d / 2}px)`,
    right: `rotateY(90deg) translateZ(${w / 2}px)`,
    left: `rotateY(-90deg) translateZ(${w / 2}px)`,
    top: `rotateX(90deg) translateZ(${h / 2}px)`,
    bottom: `rotateX(-90deg) translateZ(${h / 2}px)`,
  })[face];

const size = (face: FaceName, w: number, h: number, d: number): [number, number] =>
  face === "front" || face === "back"
    ? [w, h]
    : face === "left" || face === "right"
      ? [d, h]
      : [w, d];

type BoxProps = {
  w: number;
  h: number;
  d: number;
  /** Centre of the box inside the scene. */
  x?: number;
  y?: number;
  z?: number;
  /** Extra rotation around the viewing axis, in degrees (loose sheets). */
  rz?: number;
  yaw: number;
  pitch: number;
  faces: Partial<Record<FaceName, FaceSpec>>;
};

/** A cuboid built from up to six faces. Only the faces passed in `faces` are drawn. */
export function Box3D({ w, h, d, x = 0, y = 0, z = 0, rz = 0, yaw, pitch, faces }: BoxProps) {
  return (
    <div
      className="book3d-part"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        transformStyle: "preserve-3d",
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${rz}deg)`,
      }}
    >
      {(Object.keys(faces) as FaceName[]).map((name) => {
        const spec = faces[name];
        if (!spec) return null;
        const [fw, fh] = size(name, w, h, d);
        const shade = 1 - faceBrightness(name, yaw, pitch);
        return (
          <div
            key={name}
            className="book3d-face"
            style={{
              position: "absolute",
              left: -fw / 2,
              top: -fh / 2,
              width: fw,
              height: fh,
              transform: placement(name, w, h, d),
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              overflow: "hidden",
              boxSizing: "border-box",
              ...spec.style,
            }}
          >
            {spec.children}
            {!spec.flat && (
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `rgba(10,12,26,${shade.toFixed(3)})`,
                  pointerEvents: "none",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Soft ground shadow for the stage. Lives outside the 3D scene, so using `filter` here is safe. */
export function GroundShadow({
  width,
  depth,
  yaw,
  pitch,
  bottom,
  originTop = "50%",
}: {
  width: number;
  depth: number;
  yaw: number;
  pitch: number;
  bottom: number;
  originTop?: string;
}) {
  const cy = Math.abs(Math.cos(rad(yaw))),
    sy = Math.abs(Math.sin(rad(yaw)));
  const footprintW = width * cy + depth * sy;
  const footprintD = width * sy + depth * cy;
  const flatness = Math.max(0.12, Math.abs(Math.sin(rad(pitch))));
  const shadowH = Math.max(10, footprintD * flatness + 8);
  return (
    <>
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: `calc(${originTop} + ${bottom}px)`,
          width: footprintW * 1.18,
          height: shadowH * 1.5,
          transform: "translate(-46%, -42%)",
          borderRadius: "50%",
          background:
            "radial-gradient(closest-side, rgba(0,0,0,.34), rgba(0,0,0,.14) 60%, transparent)",
          filter: "blur(7px)",
          pointerEvents: "none",
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: `calc(${originTop} + ${bottom}px)`,
          width: footprintW * 0.92,
          height: Math.max(5, shadowH * 0.5),
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: "radial-gradient(closest-side, rgba(0,0,0,.72), transparent)",
          filter: "blur(2.5px)",
          pointerEvents: "none",
        }}
      />
    </>
  );
}
