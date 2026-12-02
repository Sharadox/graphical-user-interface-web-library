import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ChartDirection, ChartFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";
import type { ChartModel, ChartSize } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartRenderer } from "@sharadox/graphical-user-interface-web-library/chart-renderer/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { ValueFormat } from "@sharadox/graphical-user-interface-web-library/value-format/type";

export type { ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** Where a chart's legend sits: `below` (the default) or `above` the drawing, or at its `start` or `end`. */
export type ChartLegendPosition = "start" | "end" | "above" | "below";

/** What every chart takes beside its data. */
export interface ChartLook extends ValueFormat {
  /** The chart's accessible name (its drawing's title, its table's caption). */
  label: string;
  /** What it shows, in words, for screen readers. */
  description?: string;
  /** The drawing's height in pixels: eight times the size's height by default (128, 256, 384). */
  height?: number;
  /** Shows the legend (on by default where there is more than one series, and on pies). */
  legend?: boolean;
  legendPosition?: ChartLegendPosition;
  /**
   * The way the chart runs, in Box's words: its categories across (`left-to-right`, `right-to-left`; the values
   * upward) or down or up (`top-to-bottom`, `bottom-to-top`; the values from where the text starts); a pie turns
   * counterclockwise `right-to-left`. None (the default) follows the text's direction: laid out left to right and
   * mirrored whole by its style sheet where the text runs right to left (so it draws right on the server, with no
   * flash), its words never mirrored. Given, it wins, drawn on the server as it is; per breakpoint, the viewport's
   * width picks it once the client has measured it: until then (on the server too) the chart shows its loading state
   * (the skeleton's shimmer over its drawing, `aria-busy`), then draws once, never in a direction it throws away.
   */
  direction?: Responsive<ChartDirection>;
  /**
   * What draws the marks: `automatic` (the default: SVG up to `CHART_WEB_GL_THRESHOLD` marks, WebGL past it), `svg`
   * or `web-gl`. The axes, the legend, the tip and the table are the same in both.
   */
  renderer?: ChartRenderer;
  /**
   * Each mark (a slice, a bar, a point, a line, an area), in its series' color: on a filled chart filled, every other
   * turning transparent (its pressed tint) while one is hovered or reached; on any other transparent in its color's
   * pressed tint, the one focused filling (a line chart's areas rest transparent on every variant). Its properties
   * win.
   */
  mark?: PartProperties;
  /** The legend's list. */
  legendBox?: PartProperties;
  /** Each entry of the legend. */
  legendItem?: PartProperties;
  /** The tip's bubble showing a mark's value. */
  bubble?: PartProperties;
}

/** A series of values, one per category: its words, its values and, if it has one, its own color. */
export interface ChartSeries {
  label: string;
  /** One value per category, in the categories' order (a missing one counts as 0). */
  values: readonly number[];
  /** Any color of the interface; the palette's next by default. */
  color?: string;
}

/** What charts with axes take: the categories, the series, and their axes and grid. */
export interface ChartAxesLook {
  /** The categories, in order (along the bottom, or down the side). */
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** The categories' and the values' words along the axes (on by default). */
  axes?: boolean;
  /** A line across the drawing at each of the values' ticks (on by default). */
  grid?: boolean;
}

/** A legend entry: its words and its color. */
export interface ChartLegendEntry {
  label: string;
  color: string;
}

/** The numbers as a table for screen readers: its column headings and its rows (each led by its heading). */
export interface ChartTable {
  head: readonly string[];
  rows: readonly (readonly string[])[];
}

/**
 * A mark's focus: `self` while it (or its series) is hovered or reached, `other` while another is; none at rest.
 */
export type ChartFocus = "self" | "other";

/** A chart's frame: the drawing, its legend, its tip and its table. */
export interface ChartFrameProperties
  extends Omit<BaseProperties, "children" | "direction">, Omit<ChartLook, keyof ValueFormat | "legend"> {
  /** Each item's words (its tip, and what screen readers hear as the keyboard reaches it), in the keyboard's order. */
  tip: (item: number) => string;
  /** The legend's entries, one per series; none, no legend. */
  entries?: readonly ChartLegendEntry[];
  /** The numbers for screen readers, made only when needed (once the page is idle for a large chart). */
  table: () => ChartTable;
  /** The chart laid out in its drawing's size and its flow, independent of any drawing (see `ChartModel`). */
  model: (size: ChartSize, flow: ChartFlow) => ChartModel;
  /**
   * The chart's direction now (none: the text's) resolved (`chartFlow`): the way its model runs, and whether it
   * follows the text's.
   */
  flow: (direction: ChartDirection | undefined) => ChartFlow;
}
