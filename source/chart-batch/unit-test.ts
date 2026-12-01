import { expect, test } from "vitest";
import { chartBatches } from "@sharadox/graphical-user-interface-web-library/chart-batch";
import type { ChartMark, ChartMarkRole } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const mark = (role: ChartMarkRole, color: string): ChartMark => ({
  role,
  shape: { kind: "circle", x: 0, y: 0, radius: 1 },
  color,
  group: 0,
});

test("bars and slices never overlap: one batch per look whatever their order", () => {
  const marks = [mark("bar", "red"), mark("bar", "blue"), mark("bar", "red"), mark("slice", "blue")];
  expect(chartBatches(marks, (each) => each.color)).toEqual([
    { key: "red", marks: [0, 2] },
    { key: "blue", marks: [1, 3] },
  ]);
});

test("lines, areas and points may overlap: in order, a new batch whenever the look changes", () => {
  const marks = [
    mark("area", "red"),
    mark("line", "red"),
    mark("point", "red"),
    mark("point", "red"),
    mark("bar", "red"),
  ];
  expect(chartBatches(marks, (each) => `${each.role}`)).toEqual([
    { key: "area", marks: [0] },
    { key: "line", marks: [1] },
    { key: "point", marks: [2, 3] },
    { key: "bar", marks: [4] },
  ]);
});

test("a mark without a look is left out, and does not part a run", () => {
  const marks = [mark("point", "red"), mark("point", "blue"), mark("point", "red")];
  expect(chartBatches(marks, (each) => (each.color === "blue" ? undefined : each.color))).toEqual([
    { key: "red", marks: [0, 2] },
  ]);
});
