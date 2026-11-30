/**
 * How much of a QR code can be lost (covered, smudged) and still read: `low` about 7%, `medium` 15%, `quartile` 25%,
 * `high` 30%. More correction takes more modules.
 */
export type ErrorCorrection = "low" | "medium" | "quartile" | "high";

/** A square of modules left out in the middle (for a logo), from `start` along both axes, `size` modules wide. */
export interface CenterHole {
  start: number;
  size: number;
}

/** A corner of a shape's outline, in modules from the code's top left: `convex` on its outside, not on its inside. */
export interface QrOutlineCorner {
  x: number;
  y: number;
  convex: boolean;
}

/** A shape's closed outline (or a hole's in it), as its corners in order, the dark on the right. */
export type QrOutline = QrOutlineCorner[];
