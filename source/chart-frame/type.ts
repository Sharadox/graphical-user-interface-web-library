import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ValueFormat } from "@sharadox/graphical-user-interface-web-library/value-format/type";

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
   * Each mark (a slice, a bar, a point, an area), in its series' color: on a filled chart filled, every other turning
   * transparent (its pressed tint) while one is hovered or reached; on any other transparent in its color's pressed
   * tint, the one focused filling (a line chart's areas rest transparent on every variant). Its properties win.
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

/** A point of the drawing, in pixels from its top left. */
export interface ChartPoint {
  x: number;
  y: number;
}

/** What a chart draws in: the drawing's size, its text's size and direction, and each mark's properties. */
export interface ChartCanvas {
  width: number;
  height: number;
  /** The text's size in pixels, to make room for labels. */
  fontSize: number;
  rightToLeft: boolean;
  /**
   * A mark's own properties: its place in the keyboard's order, its hover, its state, its focus (`data-chart-focus`:
   * `self` while it is hovered or reached, or its series' legend entry hovered; `other` while another is) and in a
   * gradient color its gradient (`--chart-mark-paint`, an SVG paint its fill takes).
   */
  item: (index: number) => Record<string, unknown>;
  /**
   * A series' focus (`data-chart-focus`, for `markProperties`): `self` while one of its items is hovered or reached,
   * or its legend entry hovered; `other` while another series is; none at rest. For what belongs to a whole series (a
   * line, an area, every point of it).
   */
  focus: (group: number) => Record<string, unknown>;
  /**
   * What any other element drawn in a color needs to paint a gradient color with its gradient: give it these
   * properties, under a name of its own, and read the custom property named (an SVG paint) for its fill or stroke.
   */
  paint: (name: string, property: `--${string}`) => Record<string, unknown>;
}

/** What a chart drew: its marks, and the point each item's tip shows at. */
export interface ChartDrawing {
  content: ReactNode;
  anchors: readonly ChartPoint[];
}

/** A chart's frame: the drawing, its legend, its tip and its table. */
export interface ChartFrameProperties
  extends Omit<BaseProperties, "children">, Omit<ChartLook, keyof ValueFormat | "legend" | "mark"> {
  /** Each item's tip, in the keyboard's order. */
  tips: readonly string[];
  /** The legend's entries, one per series; none, no legend. */
  entries?: readonly ChartLegendEntry[];
  /** Each item's series (the legend entry it belongs to), in the keyboard's order; each item its own by default. */
  groups?: readonly number[];
  table: ChartTable;
  draw: (canvas: ChartCanvas) => ChartDrawing;
}
