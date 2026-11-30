import type { ChartSeries, ChartTable } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";

/**
 * A series' value in a category: a missing one counts as 0.
 *
 * @example
 * seriesValue({ label: "Shop", values: [10] }, 1); // 0
 */
export function seriesValue(series: ChartSeries, category: number): number {
  return series.values[category] ?? 0;
}

/**
 * A mark's tip: its category, its series where there are several, and its value in the chart's format.
 *
 * @example
 * seriesTip(["Jan"], [shop, online], 0, 1, text); // "Jan · Online: 30"
 */
export function seriesTip(
  labels: readonly string[],
  series: readonly ChartSeries[],
  category: number,
  index: number,
  text: (value: number) => string,
): string {
  const named = series.length > 1 ? ` · ${series[index]!.label}` : "";
  return `${labels[category]}${named}: ${text(seriesValue(series[index]!, category))}`;
}

/**
 * The numbers as a table: a column per series, a row per category, each value in the chart's format.
 *
 * @example
 * seriesTable(["Jan"], [shop], text); // { head: ["", "Shop"], rows: [["Jan", "10"]] }
 */
export function seriesTable(
  labels: readonly string[],
  series: readonly ChartSeries[],
  text: (value: number) => string,
): ChartTable {
  return {
    head: ["", ...series.map((each) => each.label)],
    rows: labels.map((category, index) => [category, ...series.map((each) => text(seriesValue(each, index)))]),
  };
}
