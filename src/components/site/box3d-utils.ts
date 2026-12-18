import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export type FaceName = "front" | "back" | "left" | "right" | "top" | "bottom";

const NORMALS: Record<FaceName, [number, number, number]> = {
  front: [0, 0, 1],
  back: [0, 0, -1],
  left: [-1, 0, 0],
  right: [1, 0, 0],
  top: [0, -1, 0],
  bottom: [0, 1, 0],
};
// Direction towards the light in screen space (x right, y down, z towards the viewer): upper right, in front.
const LIGHT = (() => {
  const v: [number, number, number] = [0.35, -0.7, 0.65];
  const l = Math.hypot(...v);
  return v.map((n) => n / l) as [number, number, number];
})();
const rad = (deg: number) => (deg * Math.PI) / 180;

/** 0.62 (in shadow) … 1 (fully lit, true colour) for a face of the object turned by yaw/pitch. */
export function faceBrightness(face: FaceName, yaw: number, pitch: number) {
  const [nx, ny, nz] = NORMALS[face];
  const cy = Math.cos(rad(yaw)),
    sy = Math.sin(rad(yaw)),
    cp = Math.cos(rad(pitch)),
    sp = Math.sin(rad(pitch));
  const x1 = nx * cy + nz * sy,
    z1 = -nx * sy + nz * cy;
  const y2 = ny * cp - z1 * sp,
    z2 = ny * sp + z1 * cp;
  const diffuse = Math.max(0, x1 * LIGHT[0] + y2 * LIGHT[1] + z2 * LIGHT[2]);
  return 0.62 + 0.38 * Math.min(1, diffuse / 0.5);
}

/** Drag / arrow-key orbit around the vertical axis. Pitch stays fixed so vertical swipes keep scrolling the page. */
export function useOrbit(defaultYaw: number, pitch: number) {
  const [yaw, setYaw] = useState(defaultYaw);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; yaw: number } | null>(null);
  const reset = useCallback(() => setYaw(defaultYaw), [defaultYaw]);
  const bind = {
    style: { touchAction: "pan-y" } as CSSProperties,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      start.current = { x: event.clientX, yaw };
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (start.current) setYaw(start.current.yaw + (event.clientX - start.current.x) * 0.6);
    },
    onPointerUp: () => {
      start.current = null;
      setDragging(false);
    },
    onPointerCancel: () => {
      start.current = null;
      setDragging(false);
    },
    onDoubleClick: reset,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setYaw((value) => value - 8);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setYaw((value) => value + 8);
      } else if (event.key === "Home") {
        event.preventDefault();
        reset();
      }
    },
  };
  return { yaw, pitch, dragging, bind };
}

/** Fine paper grain used on covers and sheets. */
const grainSvg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
export const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(grainSvg)}")`;
