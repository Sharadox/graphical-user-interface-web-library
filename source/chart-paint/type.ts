/** One color of a gradient, at its place along it (0 to 1). */
export interface ChartGradientStop {
  color: string;
  offset: number;
}

/** A linear gradient: the way it runs (degrees, 0 up, clockwise, as in CSS) and its colors. */
export interface ChartGradient {
  angle: number;
  stops: readonly ChartGradientStop[];
}

/** The line a gradient runs along, from its first color to its last, in a drawing's units. */
export interface ChartGradientLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
