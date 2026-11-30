/** A track's range: its ends and the step its values move by. */
export interface TrackRange {
  minimum: number;
  maximum: number;
  /** The step values move by, from the minimum. */
  step: number;
}

/** Which way a track runs: `horizontal` (along the line, following the reading direction) or `vertical` (upward). */
export type TrackOrientation = "horizontal" | "vertical";

/** How a track's keys read: its orientation and, horizontal, its reading direction. */
export interface TrackKeys extends TrackRange {
  orientation?: TrackOrientation;
  /** The page reads right to left: a horizontal track fills from the right, and its left arrow raises the value. */
  rightToLeft?: boolean;
}
