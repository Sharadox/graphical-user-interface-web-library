import { expect, test } from "vitest";
import { lineChartModel } from "@sharadox/graphical-user-interface-web-library/line-chart-model";
import type { LineChartModelOptions } from "@sharadox/graphical-user-interface-web-library/line-chart-model/type";
import type {
  ChartArea,
  ChartCircle,
  ChartPolyline,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const options: LineChartModelOptions = {
  width: 480,
  height: 256,
  fontSize: 15,
  labels: ["Mon", "Tue", "Wed"],
  series: [
    { label: "Visits", values: [10, 30, 20] },
    { label: "Sales", values: [5, 10] },
  ],
  colors: ["index", "blue"],
  area: false,
  points: "automatic",
  direction: "left-to-right",
  axes: true,
  grid: true,
  valueText: String,
};

test("per series a line through a point on each value, in its color; the points are the keyboard's items", () => {
  const model = lineChartModel(options);
  expect(model.kind).toBe("line");
  expect(model.marks.map((mark) => [mark.role, mark.color, mark.group, mark.item])).toEqual([
    ["line", "index", 0, undefined],
    ["point", "index", 0, 0],
    ["point", "index", 0, 1],
    ["point", "index", 0, 2],
    ["line", "blue", 1, undefined],
    ["point", "blue", 1, 3],
    ["point", "blue", 1, 4],
    ["point", "blue", 1, 5],
  ]);
  const line = model.marks[0]!.shape as ChartPolyline;
  const point = model.marks[1]!.shape as ChartCircle;
  expect(line.points[0]).toEqual({ x: point.x, y: point.y });
  // Each point a third of the text's size across; its tip just above it; found as the nearest.
  expect(point.radius).toBe(5);
  expect(model.items[0]).toEqual({ anchor: { x: point.x, y: point.y - 5 }, group: 0, target: point });
  expect(line.points[1]!.y).toBeLessThan(line.points[0]!.y);
  expect(line.points[0]!.x).toBeLessThan(line.points[1]!.x);
});

test("with areas, an area under each line, drawn first; points `never`, the points are quiet", () => {
  const model = lineChartModel({ ...options, area: true, points: "never" });
  expect(model.marks.slice(0, 2).map((mark) => mark.role)).toEqual(["area", "line"]);
  const area = model.marks[0]!.shape as ChartArea;
  expect(area.baseline).toBe(model.layout!.baseline);
  expect(area.along).toBe("x");
  expect(model.marks.filter((mark) => mark.role === "point").every((mark) => mark.quiet)).toBe(true);
});

test("down, the values from the left and the categories from the top; areas back to the baseline across", () => {
  const model = lineChartModel({ ...options, area: true, direction: "top-to-bottom" });
  const line = model.marks[1]!.shape as ChartPolyline;
  expect(line.points[0]!.y).toBeLessThan(line.points[1]!.y);
  expect(line.points[1]!.x).toBeGreaterThan(line.points[0]!.x);
  expect((model.marks[0]!.shape as ChartArea).along).toBe("y");
  expect(lineChartModel({ ...options, direction: "right-to-left" }).marks[1]!.shape).toMatchObject({
    x: expect.any(Number),
  });
  const turned = lineChartModel({ ...options, direction: "right-to-left" }).marks[0]!.shape as ChartPolyline;
  expect(turned.points[0]!.x).toBeGreaterThan(turned.points[1]!.x);
});

test("no categories: no line, no area, no point", () => {
  const model = lineChartModel({ ...options, labels: [], area: true });
  expect(model.marks).toEqual([]);
  expect(model.items).toEqual([]);
});

const quiet = (model: ReturnType<typeof lineChartModel>) =>
  model.marks.filter((mark) => mark.role === "point").map((mark) => mark.quiet === true);
const crowded = {
  ...options,
  labels: Array.from({ length: 400 }, (_, day) => `Day ${day + 1}`),
  series: [{ label: "Flat", values: [] }],
};

test("automatic: dots with room show; crowded ones (neighbors closer than a dot's size) are quiet, in every direction", () => {
  expect(new Set(quiet(lineChartModel(options)))).toEqual(new Set([false]));
  for (const direction of ["left-to-right", "right-to-left", "top-to-bottom", "bottom-to-top"] as const) {
    const model = lineChartModel({ ...crowded, direction });
    expect(new Set(quiet(model))).toEqual(new Set([true]));
    // Still every point an item: the one hovered or reached shows.
    expect(model.items).toHaveLength(400);
  }
  // Wide enough, the same points have room again.
  expect(new Set(quiet(lineChartModel({ ...crowded, width: 20_000 })))).toEqual(new Set([false]));
});

test("always shows the dots however crowded; never keeps them quiet however roomy", () => {
  expect(new Set(quiet(lineChartModel({ ...crowded, points: "always" })))).toEqual(new Set([false]));
  expect(new Set(quiet(lineChartModel({ ...options, points: "never" })))).toEqual(new Set([true]));
});
