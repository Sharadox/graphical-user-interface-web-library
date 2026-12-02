import type { ChartDirection } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";
import type { ChartSeries } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import type { ChartPointDisplay } from "@sharadox/graphical-user-interface-web-library/chart-point-display/type";
import type { ChartSize } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** What a line chart's model lays out: its size, its data, its colors, its areas and points, and its axes. */
export interface LineChartModelOptions extends ChartSize {
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** Each series' color. */
  colors: readonly string[];
  area: boolean;
  /** Whether each value shows its dot at rest (see `ChartPointDisplay`). */
  points: ChartPointDisplay;
  /** The way the categories run (across: values upward; down or up: values from the left). */
  direction: ChartDirection;
  axes: boolean;
  grid: boolean;
  valueText: (value: number) => string;
}
