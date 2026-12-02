import { isHorizontalFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import { short } from "@sharadox/graphical-user-interface-web-library/chart-geometry";
import type {
  ChartCircle,
  ChartItem,
  ChartMark,
  ChartModel,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import { chartLayout } from "@sharadox/graphical-user-interface-web-library/chart-layout";
import { pointsShown } from "@sharadox/graphical-user-interface-web-library/chart-point-display";
import { seriesValue } from "@sharadox/graphical-user-interface-web-library/chart-series";
import type { LineChartModelOptions } from "@sharadox/graphical-user-interface-web-library/line-chart-model/type";

/**
 * A line chart laid out, independent of any drawing: per series (in order) the area down to the baseline with
 * `area`, the line through its values, and a point on each value, in the middle of its category's band. The points
 * are quiet (shown only while hovered or reached) with `points: "never"`, and with `"automatic"` wherever two
 * neighbors along a line sit closer than a dot's own size along the categories (`pointsShown`, from their laid-out places: the same in
 * every renderer and direction). The points are the keyboard's items, series by series;
 * each one's tip shows just above it, and the pointer finds the nearest. Categories running down or up take the values
 * from the left.
 *
 * @example
 * lineChartModel({ width: 480, height: 256, fontSize: 14, labels, series, colors, area: true, points: "automatic", direction: "left-to-right", axes: true, grid: true, valueText: String });
 */
export function lineChartModel(options: LineChartModelOptions): ChartModel {
  const { labels, series, colors, area, points, direction } = options;
  const values = series.flatMap((each) => labels.map((_, category) => seriesValue(each, category)));
  const layout = chartLayout({
    ...options,
    categories: labels,
    lowest: Math.min(0, ...values),
    highest: Math.max(0, ...values),
  });
  const across = isHorizontalFlow(direction);
  const radius = short(options.fontSize / 3);
  const marks: ChartMark[] = [];
  const items: ChartItem[] = [];
  if (labels.length === 0) return { kind: "line", layout, marks, items };
  const lines = series.map((each) =>
    labels.map((_, category) => {
      const [middle, value] = [short(layout.middle(category)), short(layout.value(seriesValue(each, category)))];
      return across ? { x: middle, y: value } : { x: value, y: middle };
    }),
  );
  const quiet = !pointsShown(points, lines, radius, across ? "x" : "y");
  lines.forEach((places, order) => {
    const color = colors[order]!;
    if (area)
      marks.push({
        role: "area",
        shape: { kind: "area", points: places, baseline: short(layout.baseline), along: across ? "x" : "y" },
        color,
        group: order,
      });
    marks.push({ role: "line", shape: { kind: "line", points: places }, color, group: order });
    places.forEach(({ x, y }) => {
      const shape: ChartCircle = { kind: "circle", x, y, radius };
      marks.push({ role: "point", shape, color, group: order, item: items.length, ...(quiet && { quiet: true }) });
      items.push({ anchor: { x, y: y - radius }, group: order, target: shape });
    });
  });
  return { kind: "line", layout, marks, items };
}
