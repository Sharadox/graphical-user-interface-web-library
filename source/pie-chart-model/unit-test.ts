import { expect, test } from "vitest";
import { pieChartModel } from "@sharadox/graphical-user-interface-web-library/pie-chart-model";
import type { ChartSector } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const slices = [
  { value: 50, color: "index" },
  { value: 30, color: "blue" },
  { value: 20, color: "brand" },
];
const options = { width: 480, height: 256, slices, hole: 0, direction: "left-to-right" as const };

test("a slice per value, clockwise from the top, in the middle of the drawing, as tall as it", () => {
  const model = pieChartModel(options);
  expect(model.kind).toBe("pie");
  expect(model.layout).toBeUndefined();
  const sectors = model.marks.map((mark) => mark.shape as ChartSector);
  expect(sectors[0]).toEqual({ kind: "sector", x: 240, y: 128, inner: 0, outer: 127, from: 0, to: Math.PI });
  expect(sectors[1]!.from).toBe(Math.PI);
  expect(sectors[2]!.to).toBeCloseTo(2 * Math.PI);
  expect(model.marks.map((mark) => [mark.role, mark.color, mark.group, mark.item])).toEqual([
    ["slice", "index", 0, 0],
    ["slice", "blue", 1, 1],
    ["slice", "brand", 2, 2],
  ]);
  // Each slice's tip in the middle of its arc, halfway out.
  expect(model.items[0]!.anchor.x).toBeCloseTo(240 + 63.5);
  expect(model.items[0]!.anchor.y).toBeCloseTo(128);
  expect(model.items[0]!.target).toBe(sectors[0]);
});

test("right to left, counterclockwise; a hole makes a donut", () => {
  const model = pieChartModel({ ...options, direction: "right-to-left", hole: 0.5 });
  const first = model.marks[0]!.shape as ChartSector;
  expect(first.to).toBeCloseTo(-Math.PI);
  expect(first.inner).toBeCloseTo(63.5);
  expect(model.items[0]!.anchor.x).toBeCloseTo(240 - (127 + 63.5) / 2);
});

test("no room, no radius below 0; nothing to share, nothing drawn", () => {
  expect((pieChartModel({ ...options, width: 0 }).marks[0]!.shape as ChartSector).outer).toBe(0);
  expect(pieChartModel({ ...options, slices: [] }).marks).toEqual([]);
});
