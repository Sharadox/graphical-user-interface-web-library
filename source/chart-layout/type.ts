import type { ChartDirection } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";

/** How a chart's axes are laid out in its drawing. */
export interface ChartLayoutOptions {
  /** The drawing's size and its text's, in pixels. */
  width: number;
  height: number;
  fontSize: number;
  categories: readonly string[];
  /** The lowest and the highest values to show (0 is always shown). */
  lowest: number;
  highest: number;
  /** A tick's words. */
  valueText: (value: number) => string;
  /**
   * The way the categories run: across (`left-to-right`, `right-to-left`; the values upward) or down or up
   * (`top-to-bottom`, `bottom-to-top`; the values from the left).
   */
  direction: ChartDirection;
  axes: boolean;
  grid: boolean;
}

/** A stretch along one axis, in pixels: where it starts (its lowest coordinate) and its size. */
export interface ChartSpan {
  start: number;
  size: number;
}

/** A straight line, from one point to another, in pixels. */
export interface ChartSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Words along an axis: where they go, which of their ends sits there (`start`, the left one; `middle`; `end`, the
 * right one: the drawing's words always read left to right in their own order, never mirrored), and where their line
 * sits (`middle` on the point, `hanging` below it).
 */
export interface ChartLabel {
  x: number;
  y: number;
  text: string;
  anchor: "start" | "middle" | "end";
  baseline: "middle" | "hanging";
  kind: "value" | "category";
}

/** A box, in pixels. */
export interface ChartBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A chart's axes laid out: where values and categories go, and the lines and words to draw. */
export interface ChartLayout {
  direction: ChartDirection;
  /** Where the marks go. */
  plot: ChartBox;
  /** A value's coordinate along the values' axis (y when the categories run across, x when they run down or up). */
  value: (value: number) => number;
  /** The values' baseline: 0's coordinate. */
  baseline: number;
  /** One of `parts` equal slots of a category's band (its padding left out), in the categories' order. */
  slot: (category: number, part: number, parts: number) => ChartSpan;
  /** The middle of a category's band. */
  middle: (category: number) => number;
  /** A line across the plot at each tick (none without the grid). */
  grid: readonly ChartSegment[];
  /** The baseline's line. */
  axis: ChartSegment;
  /** The values' and the categories' words (none without axes). */
  labels: readonly ChartLabel[];
}
