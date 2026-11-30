/** The line a gradient runs along, across a box: each end as shares (0 to 1) of its width (`x`) and height (`y`). */
export interface GradientLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** A gradient color's paint server: its id, the line it runs along and its colors, in order (CSS colors). */
export interface InterfaceGradient {
  id: string;
  line: GradientLine;
  stops: readonly string[];
}
