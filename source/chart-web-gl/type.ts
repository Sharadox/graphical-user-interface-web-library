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

/** How a batch draws: triangles, or round points (one vertex each). */
export type ChartWebGlMode = "triangles" | "points";

/** A point's outline: its color and its width, in pixels. */
export interface ChartWebGlStroke {
  color: ChartColor;
  width: number;
}

/**
 * Marks painted alike: their vertices, four numbers each (x and y in pixels, the depth from -1 to 1, lower on top,
 * and a point's diameter in pixels, 0 for a triangle's), drawn as triangles or as round points (outlined by `stroke`).
 */
export interface ChartWebGlBatch {
  mode: ChartWebGlMode;
  paint: ChartWebGlPaint;
  stroke?: ChartWebGlStroke;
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

/** Where a scene is drawn: for which chart (it keeps its own buffers), and in how many device pixels. */
export interface ChartWebGlTarget {
  owner: object;
  pixelWidth: number;
  pixelHeight: number;
}
