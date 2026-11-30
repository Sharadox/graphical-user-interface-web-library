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

/**
 * A QR code's dark modules as path data: `runs` (each row's runs of dark modules, a zero-length line for a lone one)
 * and `dots` (one zero-length line per module), both meant for a 1-wide stroke whose caps draw the modules, around
 * module centers at `x + 0.5`, `y + 0.5` (translate the path by half a module).
 */
export interface QrPaths {
  runs: string;
  dots: string;
}
