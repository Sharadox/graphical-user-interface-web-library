import type { ReactNode } from "react";
import type { ChartCanvas } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";

/** How a chart's axes are laid out. */
export interface ChartAxesOptions {
  canvas: ChartCanvas;
  categories: readonly string[];
  /** The lowest and the highest values to show (0 is always shown). */
  lowest: number;
  highest: number;
  /** A tick's words. */
  valueText: (value: number) => string;
  /** `vertical`: values upward, categories along the line; `horizontal`: values along the line, categories down. */
  orientation: "vertical" | "horizontal";
  axes: boolean;
  grid: boolean;
}

/** A stretch along one axis, in pixels: where it starts (its lowest coordinate) and its size. */
export interface ChartSpan {
  start: number;
  size: number;
}

/** A chart's axes laid out: where values and categories go, and what to draw. */
export interface ChartAxes {
  /** A value's coordinate along the value axis (y upright, x lying), in pixels. */
  value: (value: number) => number;
  /** The value axis's baseline: 0's coordinate. */
  baseline: number;
  /** One of `parts` equal slots of a category's band (its padding left out), in the reading order. */
  slot: (category: number, part: number, parts: number) => ChartSpan;
  /** The grid, the baseline and the axes' words. */
  content: ReactNode;
}
