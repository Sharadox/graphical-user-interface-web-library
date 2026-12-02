import { expect, test } from "vitest";
import { pointsShown } from "@sharadox/graphical-user-interface-web-library/chart-point-display";

const row = (gap: number, count = 4) => Array.from({ length: count }, (_, index) => ({ x: index * gap, y: 0 }));
const column = (gap: number) => row(gap).map(({ x, y }) => ({ x: y, y: -x }));

test("always and never decide alone, however crowded", () => {
  expect(pointsShown("always", [row(1)], 5, "x")).toBe(true);
  expect(pointsShown("never", [row(100)], 5, "x")).toBe(false);
});

test("automatic: shown while every point is at least a dot's size (its diameter) from its neighbors", () => {
  expect(pointsShown("automatic", [row(10)], 5, "x")).toBe(true);
  expect(pointsShown("automatic", [row(9.99)], 5, "x")).toBe(false);
});

test("automatic: measured along the categories, so a steep but crowded line hides them too, in any direction", () => {
  const steep = [
    { x: 0, y: 0 },
    { x: 2, y: 40 },
    { x: 4, y: 0 },
  ];
  expect(pointsShown("automatic", [row(20), steep], 5, "x")).toBe(false);
  // Down or up the side, along y (either way).
  expect(pointsShown("automatic", [column(20)], 5, "y")).toBe(true);
  expect(pointsShown("automatic", [column(5)], 5, "y")).toBe(false);
  expect(pointsShown("automatic", [column(5).map(({ x, y }, index) => ({ x: x + index * 50, y }))], 5, "y")).toBe(
    false,
  );
});

test("automatic: only neighbors along a line count, never points of different lines meeting", () => {
  expect(pointsShown("automatic", [row(20), row(20)], 5, "x")).toBe(true);
});

test("automatic: no points or a lone one never crowd", () => {
  expect(pointsShown("automatic", [], 5, "x")).toBe(true);
  expect(pointsShown("automatic", [[{ x: 0, y: 0 }], []], 5, "x")).toBe(true);
});
