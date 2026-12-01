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
}
