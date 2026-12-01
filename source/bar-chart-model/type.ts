import type { ChartDirection } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";
import type { ChartSeries } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import type { ChartSize } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** What a bar chart's model lays out: its size, its data, its colors and its axes. */
export interface BarChartModelOptions extends ChartSize {
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** Each series' color. */
  colors: readonly string[];
  stacked: boolean;
  /** The way the categories run (across: bars standing up; down or up: bars lying from the left). */
  direction: ChartDirection;
  axes: boolean;
  grid: boolean;
  valueText: (value: number) => string;
}
