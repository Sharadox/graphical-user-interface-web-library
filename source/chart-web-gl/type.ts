import type { ChartColor } from "@sharadox/graphical-user-interface-web-library/chart-color/type";
import type { ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** One color of a gradient, at its place along it (0 to 1). */
export interface ChartWebGlStop {
  color: ChartColor;
  offset: number;
}

/** A linear gradient across the drawing, from its start to its end (in the drawing's pixels, as shown). */
export interface ChartWebGlGradient {
  start: ChartPoint;
  end: ChartPoint;
  stops: readonly ChartWebGlStop[];
}

/** What a batch of marks is painted with: a flat color, or a gradient (a gradient color's). */
export interface ChartWebGlPaint {
  color: ChartColor;
  gradient?: ChartWebGlGradient;
}

/** Marks painted alike: their triangles, each vertex its x and y in pixels and its depth (-1 to 1, lower on top). */
export interface ChartWebGlBatch {
  paint: ChartWebGlPaint;
  vertices: Float32Array;
}

/** What the graphics card draws: the drawing's size in pixels, whether it is mirrored, and its batches in order. */
export interface ChartWebGlScene {
  width: number;
  height: number;
  /** Mirrored left to right (a chart following right-to-left text). */
  mirrored: boolean;
  batches: readonly ChartWebGlBatch[];
}
