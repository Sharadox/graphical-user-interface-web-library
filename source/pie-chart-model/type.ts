import type { ChartDirection } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";

/** A slice the pie draws: its value (positive) and its color. */
export interface PieChartModelSlice {
  value: number;
  color: string;
}

/** What a pie's model lays out: its drawing's size, its slices, its hole and its direction. */
export interface PieChartModelOptions {
  width: number;
  height: number;
  slices: readonly PieChartModelSlice[];
  /** The hole's radius, a share of the pie's (0 to 1). */
  hole: number;
  /** `right-to-left` turns counterclockwise; any other clockwise. */
  direction: ChartDirection;
}
