/** Single source of truth for JS-driven motion. CSS mirrors these in styles/motion.css. */
export const duration = {
  instant: 0.12,
  fast: 0.18,
  standard: 0.28,
  relaxed: 0.45,
  cinematic: 0.7,
} as const;

export const ease = {
  out: [0.22, 1, 0.36, 1],
  in: [0.55, 0, 1, 0.45],
} as const;

/** Tuned for interactive elements: quick to settle, with almost no overshoot. */
export const spring = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const;
