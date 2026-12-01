import type {
  ChartItem,
  ChartMark,
  ChartModel,
  ChartSector,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import { pointAt } from "@sharadox/graphical-user-interface-web-library/chart-geometry";
import type { PieChartModelOptions } from "@sharadox/graphical-user-interface-web-library/pie-chart-model/type";

/**
 * A pie laid out, independent of any drawing: in the middle of the drawing, as large as its smaller side allows, a
 * slice per value from the top, clockwise (counterclockwise `right-to-left`), each its share of the whole turn, around
 * a hole of `hole` times its radius. Each slice's tip shows in the middle of its arc, halfway out; the pointer finds it
 * by holding it.
 *
 * @example
 * pieChartModel({ width: 480, height: 256, slices: [{ value: 3, color: "index" }], hole: 0.6, direction: "left-to-right" });
 */
export function pieChartModel({ width, height, slices, hole, direction }: PieChartModelOptions): ChartModel {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const center = { x: width / 2, y: height / 2 };
  const outer = Math.max(0, Math.min(width, height) / 2 - 1);
  const inner = outer * hole;
  const turn = direction === "right-to-left" ? -1 : 1;
  const marks: ChartMark[] = [];
  const items: ChartItem[] = [];
  let angle = 0;
  slices.forEach((slice, index) => {
    const from = angle;
    const to = (angle += turn * (slice.value / total) * 2 * Math.PI);
    const shape: ChartSector = { kind: "sector", ...center, inner, outer, from, to };
    marks.push({ role: "slice", shape, color: slice.color, group: index, item: index });
    items.push({ anchor: pointAt(center, (outer + inner) / 2, (from + to) / 2), group: index, target: shape });
  });
  return { kind: "pie", marks, items };
}
