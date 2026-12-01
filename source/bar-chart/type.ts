import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ChartAxesLook, ChartLook } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";

/** Bars standing up from the bottom (`vertical`, the default) or lying from the side the text starts at. */
export type BarChartOrientation = "vertical" | "horizontal";

/**
 * A bar chart: a bar per category and series, grouped side by side or stacked. It builds on Box: every base property
 * goes to its figure and wins over its defaults.
 */
export interface BarChartProperties extends Omit<BaseProperties, "children" | "direction">, ChartLook, ChartAxesLook {
  orientation?: BarChartOrientation;
  /** Each category's series one on another (negative values below the baseline) rather than side by side. */
  stacked?: boolean;
}
