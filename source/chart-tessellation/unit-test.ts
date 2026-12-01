import { expect, test } from "vitest";
import {
  fillTriangles,
  segmentTriangles,
  shapeOutline,
  strokeTriangles,
} from "@sharadox/graphical-user-interface-web-library/chart-tessellation";

/** The area the triangles cover (each counted once, whichever way round). */
const area = (triangles: readonly number[]) => {
  let sum = 0;
  for (let index = 0; index < triangles.length; index += 6) {
    const [ax, ay, bx, by, cx, cy] = triangles.slice(index, index + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    sum += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
  }
  return sum;
};

/** Whether a number is within a share of another (arcs are drawn as straight steps, within a tenth of a pixel). */
const near = (actual: number, expected: number, share = 0.02) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * share);

const box = { kind: "rectangle", x: 10, y: 20, width: 40, height: 10 } as const;

test("a box with square corners: two triangles' worth, its whole area", () => {
  const triangles = fillTriangles(box);
  expect(triangles.length % 6).toBe(0);
  expect(area(triangles)).toBeCloseTo(400);
});

test("its corners round with the corner style, the radius never past half its smaller side: never an oval", () => {
  // A radius of 2: each corner loses (1 - π/4) of its square.
  near(area(fillTriangles(box, 2)), 400 - 4 * (1 - Math.PI / 4) * 4);
  // A radius of 24 on a box 10 tall: clamped to 5, so its ends are half circles.
  const clamped = 400 - 4 * (1 - Math.PI / 4) * 25;
  near(area(fillTriangles(box, 24)), clamped);
  const outline = shapeOutline(box, 24);
  // Its ends are round: every point of the outline within 5 of the line through its middle.
  for (const { x, y } of outline) {
    const nearest = { x: Math.min(45, Math.max(15, x)), y: 25 };
    expect(Math.hypot(x - nearest.x, y - nearest.y)).toBeCloseTo(5);
  }
  // A thin bar: fully round ends, the same radius both ways.
  const thin = { kind: "rectangle", x: 0, y: 0, width: 4, height: 100 } as const;
  const ends = shapeOutline(thin, 24).filter(({ y }) => y < 2);
  for (const { x, y } of ends) expect(Math.hypot(x - 2, y - 2)).toBeCloseTo(2);
});

test("an empty box draws nothing", () => {
  expect(fillTriangles({ ...box, height: 0 })).toEqual([]);
  expect(shapeOutline({ ...box, width: 0 })).toEqual([]);
});

test("a circle and a slice cover their areas; a donut's slice leaves its hole", () => {
  near(area(fillTriangles({ kind: "circle", x: 0, y: 0, radius: 10 })), Math.PI * 100);
  near(area(fillTriangles({ kind: "circle", x: 0, y: 0, radius: 0.05 })), Math.PI * 0.0025, 0.05);
  const sector = { kind: "sector", x: 0, y: 0, inner: 0, outer: 10, from: 0, to: Math.PI } as const;
  near(area(fillTriangles(sector)), Math.PI * 50);
  near(area(fillTriangles({ ...sector, to: -Math.PI })), Math.PI * 50);
  near(area(fillTriangles({ ...sector, inner: 5 })), (Math.PI * (100 - 25)) / 2);
  expect(shapeOutline({ ...sector, inner: 5 }).length).toBeGreaterThan(8);
  expect(shapeOutline(sector)[0]).toEqual({ x: 0, y: 0 });
});

test("an area covers what lies between its line and the baseline, either way along", () => {
  const points = [
    { x: 0, y: 10 },
    { x: 10, y: 0 },
    { x: 20, y: 10 },
  ];
  expect(area(fillTriangles({ kind: "area", points, baseline: 20, along: "x" }))).toBeCloseTo(300);
  expect(area(fillTriangles({ kind: "area", points, baseline: 0, along: "y" }))).toBeCloseTo(0 + 50 + 50 + 0 + 100, 0);
  expect(shapeOutline({ kind: "area", points, baseline: 20, along: "x" })).toHaveLength(5);
  expect(shapeOutline({ kind: "area", points, baseline: 0, along: "y" })[0]).toEqual({ x: 0, y: 10 });
  expect(fillTriangles({ kind: "area", points: [], baseline: 0, along: "x" })).toEqual([]);
  expect(shapeOutline({ kind: "area", points: [], baseline: 0, along: "x" })).toEqual([]);
});

test("an area whose line crosses the baseline covers each side once, as SVG fills it, never the quad between", () => {
  const crossing = [
    { x: 0, y: -10 },
    { x: 10, y: 10 },
  ];
  expect(area(fillTriangles({ kind: "area", points: crossing, baseline: 0, along: "x" }))).toBeCloseTo(50);
  const across = crossing.map(({ x, y }) => ({ x: y, y: x }));
  expect(area(fillTriangles({ kind: "area", points: across, baseline: 0, along: "y" }))).toBeCloseTo(50);
});

test("a line has no inside: it is stroked", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ];
  expect(fillTriangles({ kind: "line", points })).toEqual([]);
  expect(shapeOutline({ kind: "line", points })).toEqual(points);
});

test("an open stroke: its segments, with round joins and ends, as thick as asked", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
  ];
  // A 100-long, 4-thick segment, and two round ends of radius 2 (each half outside it).
  expect(area(strokeTriangles(points, 4, false))).toBeGreaterThanOrEqual(400);
  const segment = strokeTriangles(points, 4, false).slice(0, 12);
  expect(area(segment)).toBeCloseTo(400);
  expect(strokeTriangles([points[0]!], 4, false).length).toBeGreaterThan(0);
  expect(strokeTriangles([], 4, false)).toEqual([]);
  expect(strokeTriangles(points, 0, false)).toEqual([]);
});

test("a closed stroke: a band around the outline, mitered at its corners, centered on it", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];
  // From 12 by 12 outside to 8 by 8 inside.
  expect(area(strokeTriangles(square, 2, true))).toBeCloseTo(144 - 64);
  // A point repeated (no direction there) is skipped.
  expect(area(strokeTriangles([...square, { x: 0, y: 10 }], 2, true))).toBeCloseTo(80);
  expect(strokeTriangles(square.slice(0, 2), 2, true)).toEqual([]);
  // A corner turning straight back: its miter reaches no further than its limit.
  const spike = strokeTriangles(
    [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 0 },
    ],
    2,
    true,
  );
  expect(spike.every(Number.isFinite)).toBe(true);
  // An open stroke's segment of no length: just its round ends.
  expect(
    strokeTriangles(
      [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
      ],
      2,
      false,
    ).every(Number.isFinite),
  ).toBe(true);
});

test("a line's segments alone, without their joins: a band per segment", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 50 },
  ];
  expect(area(segmentTriangles(points, 4))).toBeCloseTo(400 + 200);
  expect(segmentTriangles(points.slice(0, 1), 4)).toEqual([]);
});
