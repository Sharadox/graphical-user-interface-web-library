import type { BarChartModelOptions } from "@sharadox/graphical-user-interface-web-library/bar-chart-model/type";
import { isHorizontalFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import type {
  ChartGrowth,
  ChartItem,
  ChartMark,
  ChartModel,
  ChartRectangle,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import { chartLayout } from "@sharadox/graphical-user-interface-web-library/chart-layout";
import { seriesValue } from "@sharadox/graphical-user-interface-web-library/chart-series";

/**
 * A bar chart laid out, independent of any drawing: a bar per category and series, category by category and series by
 * series (the keyboard's order), side by side or `stacked` (each category's positive values adding up from the
 * baseline, its negative ones below it). Categories running across stand their bars up from the baseline; running down
 * or up, the bars lie from it. Each bar's tip shows at the middle of its top (its far side's middle when lying), and
 * the pointer finds it by holding it.
 *
 * @example
 * barChartModel({ width: 480, height: 256, fontSize: 14, labels, series, colors, stacked: false, direction: "left-to-right", axes: true, grid: true, valueText: String });
 */
export function barChartModel(options: BarChartModelOptions): ChartModel {
  const { labels, series, colors, stacked, direction } = options;
  const at = (category: number, index: number) => seriesValue(series[index]!, category);
  const entries = labels.flatMap((_, category) =>
    series.map((__, order) => ({ category, series: order, value: at(category, order) })),
  );
  // Stacked, each category's positive values add up above the baseline and its negative ones below.
  const totals = labels.map((_, category) =>
    series.reduce<[number, number]>(
      ([low, high], __, index) => {
        const value = at(category, index);
        return value < 0 ? [low + value, high] : [low, high + value];
      },
      [0, 0],
    ),
  );
  const values = stacked ? totals.flat() : entries.map((entry) => entry.value);
  const layout = chartLayout({
    ...options,
    categories: labels,
    lowest: Math.min(0, ...values),
    highest: Math.max(0, ...values),
  });
  const upright = isHorizontalFlow(direction);
  const stacks = labels.map(() => [0, 0]);
  const marks: ChartMark[] = [];
  const items: ChartItem[] = [];
  entries.forEach((entry, index) => {
    const stack = stacks[entry.category]!;
    const side = entry.value < 0 ? 0 : 1;
    const from = stacked ? stack[side]! : 0;
    const to = from + entry.value;
    if (stacked) stack[side] = to;
    const across = stacked
      ? layout.slot(entry.category, 0, 1)
      : layout.slot(entry.category, entry.series, series.length);
    const [one, other] = [layout.value(from), layout.value(to)];
    const low = Math.min(one, other);
    const size = Math.abs(one - other);
    const grow: ChartGrowth = upright ? (entry.value < 0 ? "down" : "up") : other < one ? "left" : "right";
    const shape: ChartRectangle = upright
      ? { kind: "rectangle", x: across.start, y: low, width: across.size, height: size }
      : { kind: "rectangle", x: low, y: across.start, width: size, height: across.size };
    marks.push({ role: "bar", shape, color: colors[entry.series]!, group: entry.series, item: index, grow });
    items.push({
      anchor: upright ? { x: across.start + across.size / 2, y: low } : { x: low + size / 2, y: across.start },
      group: entry.series,
      target: shape,
    });
  });
  return { kind: "bar", layout, marks, items };
}
