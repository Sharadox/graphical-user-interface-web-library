import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ChartLook } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";

/** A slice: its words, its value (only a positive one is drawn) and, if it has one, its own color. */
export interface PieSlice {
  label: string;
  value: number;
  /** Any color of the interface; the palette's next by default. */
  color?: string;
}

/**
 * A pie chart, or a donut. It builds on Box: every base property but `direction` (the chart's own) goes to its figure and wins over its defaults.
 */
export interface PieChartProperties extends Omit<BaseProperties, "children" | "direction">, ChartLook {
  data: readonly PieSlice[];
  /** A hole in the middle: a donut (its inner radius 60% of the outer by default). */
  donut?: boolean;
  /** The hole's radius, a share of the pie's (0 to 1); any above 0 makes a donut. */
  innerRadius?: number;
}
