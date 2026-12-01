import { expect, test } from "vitest";
import { chartSpatialIndex } from "@sharadox/graphical-user-interface-web-library/chart-spatial-index";
import type { ChartItem } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const bar = (x: number, y: number, width: number, height: number): ChartItem => ({
  anchor: { x, y },
  group: 0,
  target: { kind: "rectangle", x, y, width, height },
});
const point = (x: number, y: number): ChartItem => ({
  anchor: { x, y },
  group: 0,
  target: { kind: "circle", x, y, radius: 3 },
});

test("a box or a slice is found by holding the pointer; the one drawn last wins where they overlap", () => {
  const index = chartSpatialIndex([bar(0, 0, 10, 100), bar(20, 50, 10, 50), bar(25, 60, 10, 10)], 200, 100);
  expect(index.find({ x: 5, y: 50 })).toBe(0);
  expect(index.find({ x: 22, y: 55 })).toBe(1);
  expect(index.find({ x: 27, y: 65 })).toBe(2);
  // Between the bars, nothing.
  expect(index.find({ x: 15, y: 50 })).toBeUndefined();
  // Outside the drawing too.
  expect(index.find({ x: -50, y: 500 })).toBeUndefined();
  const slice = chartSpatialIndex(
    [
      {
        anchor: { x: 0, y: 0 },
        group: 0,
        target: { kind: "sector", x: 50, y: 50, inner: 0, outer: 40, from: 0, to: 3 },
      },
    ],
    100,
    100,
  );
  expect(slice.find({ x: 70, y: 50 })).toBe(0);
  expect(slice.find({ x: 30, y: 50 })).toBeUndefined();
});

test("a point is found as the nearest one, anywhere, or within a reach", () => {
  const items = [point(10, 10), point(90, 90), point(50, 52), point(51, 50)];
  const index = chartSpatialIndex(items, 100, 100);
  expect(index.find({ x: 12, y: 8 })).toBe(0);
  expect(index.find({ x: 99, y: 70 })).toBe(1);
  expect(index.find({ x: 52, y: 49 })).toBe(3);
  // Far outside the drawing: still the nearest.
  expect(index.find({ x: -1000, y: -1000 })).toBe(0);
  expect(chartSpatialIndex(items, 100, 100, 5).find({ x: 30, y: 30 })).toBeUndefined();
  expect(chartSpatialIndex(items, 100, 100, 5).find({ x: 12, y: 12 })).toBe(0);
});

test("thousands of points: the nearest still, looking only around the pointer", () => {
  const many = Array.from({ length: 5000 }, (_, index) => point((index % 100) * 10, Math.floor(index / 100) * 10));
  const index = chartSpatialIndex(many, 1000, 500);
  expect(index.find({ x: 333, y: 247 })).toBe(25 * 100 + 33);
});

test("nothing to find: nothing", () => {
  expect(chartSpatialIndex([], 0, 0).find({ x: 0, y: 0 })).toBeUndefined();
});
