import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ChartAxesLook, ChartLook } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";

/**
 * A line chart: a line per series through its value in each category. It builds on Box: every base property goes to
 * its figure and wins over its defaults.
 */
export interface LineChartProperties extends Omit<BaseProperties, "children" | "direction">, ChartLook, ChartAxesLook {
  /**
   * The area between each line and the baseline, in its color's see-through tint (filled while its series is
   * focused).
   */
  area?: boolean;
  /** A point on each value (on by default); without, a point shows only while hovered or reached by the keyboard. */
  points?: boolean;
}
