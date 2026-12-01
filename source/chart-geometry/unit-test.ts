import { expect, test } from "vitest";
import {
  pointAt,
  shapeBounds,
  shapeContains,
  shapePath,
  short,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry";

test("a number short enough for a path", () => {
  expect(short(1.23456)).toBe(1.23);
  expect(short(-0.001)).toBe(0);
});

test("a point at a radius and an angle: 0 at the top, clockwise", () => {
  expect(pointAt({ x: 10, y: 10 }, 5, 0)).toEqual({ x: 10, y: 5 });
  expect(pointAt({ x: 10, y: 10 }, 5, Math.PI / 2)).toEqual({ x: 15, y: 10 });
  expect(pointAt({ x: 10, y: 10 }, 5, -Math.PI / 2)).toEqual({ x: 5, y: 10 });
});

const sector = { kind: "sector", x: 100, y: 100, inner: 0, outer: 50, from: 0, to: Math.PI / 2 } as const;

test("a slice: an arc from the center, clockwise; counterclockwise when it runs back; through its hole in a donut", () => {
  expect(shapePath(sector)).toBe("M 100 50 A 50 50 0 0 1 150 100 L 100 100 Z");
  expect(shapePath({ ...sector, to: -Math.PI / 2 })).toBe("M 100 50 A 50 50 0 0 0 50 100 L 100 100 Z");
  expect(shapePath({ ...sector, to: 1.5 * Math.PI })).toBe("M 100 50 A 50 50 0 1 1 50 100 L 100 100 Z");
  expect(shapePath({ ...sector, inner: 20 })).toBe("M 100 50 A 50 50 0 0 1 150 100 L 120 100 A 20 20 0 0 0 100 80 Z");
});

test("a whole circle is two halves, and a ring's hole two more the other way", () => {
  expect(shapePath({ ...sector, to: 2 * Math.PI })).toBe("M 100 50 A 50 50 0 0 1 100 150 A 50 50 0 0 1 100 50 Z");
  expect(shapePath({ ...sector, inner: 20, to: -2 * Math.PI })).toBe(
    "M 100 50 A 50 50 0 0 0 100 150 A 50 50 0 0 0 100 50 Z M 100 80 A 20 20 0 0 1 100 120 A 20 20 0 0 1 100 80 Z",
  );
});

const points = [
  { x: 10, y: 20 },
  { x: 30, y: 5 },
];

test("a line through its points; an area down to its baseline, across or along", () => {
  expect(shapePath({ kind: "line", points })).toBe("M 10 20 L 30 5");
  expect(shapePath({ kind: "area", points, baseline: 40, along: "x" })).toBe("M 10 40 L 10 20 L 30 5 L 30 40 Z");
  expect(shapePath({ kind: "area", points, baseline: 0, along: "y" })).toBe("M 0 20 L 10 20 L 30 5 L 0 5 Z");
  expect(shapePath({ kind: "line", points: [] })).toBe("");
  expect(shapePath({ kind: "area", points: [], baseline: 0, along: "x" })).toBe("");
});

test("a box and a circle have no path: they draw as themselves", () => {
  expect(shapePath({ kind: "rectangle", x: 0, y: 0, width: 1, height: 1 })).toBe("");
  expect(shapePath({ kind: "circle", x: 0, y: 0, radius: 1 })).toBe("");
});

test("every shape's bounds", () => {
  expect(shapeBounds({ kind: "rectangle", x: 1, y: 2, width: 3, height: 4 })).toEqual({
    left: 1,
    top: 2,
    right: 4,
    bottom: 6,
  });
  expect(shapeBounds({ kind: "circle", x: 10, y: 10, radius: 2 })).toEqual({ left: 8, top: 8, right: 12, bottom: 12 });
  // A quarter from the top to the right: its corners and the arc's ends.
  expect(shapeBounds(sector)).toEqual({ left: 100, top: 50, right: 150, bottom: 100 });
  // Past the right, the arc's widest point counts too.
  expect(shapeBounds({ ...sector, inner: 10, to: Math.PI })).toEqual({ left: 100, top: 50, right: 150, bottom: 150 });
  // Counterclockwise the whole way round: the whole circle.
  expect(shapeBounds({ ...sector, to: -2 * Math.PI })).toEqual({ left: 50, top: 50, right: 150, bottom: 150 });
  expect(shapeBounds({ kind: "area", points, baseline: 40, along: "x" })).toEqual({
    left: 10,
    top: 5,
    right: 30,
    bottom: 40,
  });
  expect(shapeBounds({ kind: "area", points, baseline: 0, along: "y" })).toEqual({
    left: 0,
    top: 5,
    right: 30,
    bottom: 20,
  });
  expect(shapeBounds({ kind: "line", points })).toEqual({ left: 10, top: 5, right: 30, bottom: 20 });
});

test("a box and a slice hold the points inside them; nothing else holds any", () => {
  const box = { kind: "rectangle", x: 0, y: 0, width: 10, height: 5 } as const;
  expect(shapeContains(box, { x: 5, y: 5 })).toBe(true);
  expect(shapeContains(box, { x: 11, y: 1 })).toBe(false);
  expect(shapeContains(sector, { x: 120, y: 80 })).toBe(true);
  expect(shapeContains(sector, { x: 80, y: 80 })).toBe(false);
  expect(shapeContains(sector, { x: 200, y: 100 })).toBe(false);
  // In a donut's hole, nothing.
  expect(shapeContains({ ...sector, inner: 30 }, { x: 105, y: 95 })).toBe(false);
  // Counterclockwise, the other side.
  expect(shapeContains({ ...sector, to: -Math.PI / 2 }, { x: 80, y: 80 })).toBe(true);
  expect(shapeContains({ ...sector, to: 2 * Math.PI }, { x: 80, y: 120 })).toBe(true);
  expect(shapeContains({ kind: "circle", x: 0, y: 0, radius: 2 }, { x: 1, y: 1 })).toBe(true);
  expect(shapeContains({ kind: "circle", x: 0, y: 0, radius: 2 }, { x: 2, y: 2 })).toBe(false);
  expect(shapeContains({ kind: "line", points }, { x: 10, y: 20 })).toBe(false);
});
