import type { ChartColor } from "@sharadox/graphical-user-interface-web-library/chart-color/type";
import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartWebGlPaint } from "@sharadox/graphical-user-interface-web-library/chart-web-gl/type";

/**
 * How a mark is painted, as the browser resolved its look: its fill (a line's stroke), its outline if it has one, and
 * its corner radius; each under a key, the same for every mark painted alike.
 */
export interface ChartMarkPaint {
  key: string;
  fill: ChartWebGlPaint;
  stroke?: { key: string; paint: { color: ChartColor }; width: number };
  radius: number;
}

/** What a chart's WebGL scene is built from. */
export interface ChartWebGlSceneOptions {
  marks: readonly ChartMark[];
  /** Each mark's paint; none leaves it out (a quiet point at rest). */
  paintOf: (mark: ChartMark, index: number) => ChartMarkPaint | undefined;
  /** A line's thickness, in pixels. */
  lineWidth: number;
  width: number;
  height: number;
  mirrored: boolean;
  /** The largest point the graphics card draws, in pixels (64 by default): a larger circle is made of triangles. */
  largestPoint?: number;
  /** The mark the pointer or the keyboard is on, drawn again over everything in its own paint. */
  overlay?: { index: number; paint: ChartMarkPaint };
  /** Where each batch's array is kept, by its paint and its marks, to hand the same array again. */
  kept?: Map<string, Float32Array>;
  /** Where each mark's triangles are kept, made again only for another radius or line thickness. */
  cache?: WeakMap<ChartMark, ChartMarkTriangles>;
}

/** A mark's triangles, as made for a corner radius and a line thickness: its inside, and its outline's stroke. */
export interface ChartMarkTriangles {
  radius: number;
  lineWidth: number;
  inside: readonly number[];
  /** Its outline's stroke, by its width (made when first asked). */
  outline: readonly number[];
  outlineWidth?: number;
}
