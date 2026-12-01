import { expect, test } from "vitest";
import { chartWebGlScene } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene";
import type { ChartMarkPaint } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene/type";
import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const bar = (x: number, color: string, group: number): ChartMark => ({
  role: "bar",
  shape: { kind: "rectangle", x, y: 0, width: 10, height: 20 },
  color,
  group,
  item: x,
});
const red = { color: [1, 0, 0, 1] as const };
const blue = { color: [0, 0, 1, 1] as const };
const paints: Record<string, ChartMarkPaint> = {
  red: { key: "red", fill: red, radius: 0 },
  blue: { key: "blue", fill: blue, radius: 0, stroke: { key: "black", paint: { color: [0, 0, 0, 1] }, width: 1 } },
};
const base = { width: 100, height: 50, mirrored: false, lineWidth: 2 };

/** Each vertex's depth in a batch. */
const depths = (vertices: Float32Array) => [...vertices].filter((_, index) => index % 3 === 2);

test("bars and slices never overlap: one batch per look, whatever their order", () => {
  const marks = [bar(0, "red", 0), bar(10, "blue", 1), bar(20, "red", 0), bar(30, "blue", 1)];
  const scene = chartWebGlScene({ ...base, marks, paintOf: (mark) => paints[mark.color] });
  expect(scene.batches.map((batch) => batch.paint)).toEqual([red, blue, { color: [0, 0, 0, 1] }]);
  // Two boxes (four triangles from the middle to each side, three vertices of three numbers) per fill batch.
  expect(scene.batches[0]!.vertices.length).toBe(2 * 4 * 3 * 3);
  // Each mark over the ones before it: a lower depth; its outline over itself.
  const [first, second] = [depths(scene.batches[0]!.vertices)[0]!, depths(scene.batches[1]!.vertices)[0]!];
  expect(second).toBeLessThan(first);
  expect(depths(scene.batches[2]!.vertices)[0]).toBeLessThan(second);
  expect(Math.max(...[...scene.batches.flatMap((batch) => depths(batch.vertices))].map(Math.abs))).toBeLessThan(1);
  expect(scene).toMatchObject({ width: 100, height: 50, mirrored: false });
});

test("lines, areas and points may overlap: drawn in order, a new batch whenever the look changes", () => {
  const points: ChartMark[] = [
    {
      role: "area",
      shape: {
        kind: "area",
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 10 },
        ],
        baseline: 20,
        along: "x",
      },
      color: "red",
      group: 0,
    },
    {
      role: "line",
      shape: {
        kind: "line",
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 10 },
        ],
      },
      color: "red",
      group: 0,
    },
    { role: "point", shape: { kind: "circle", x: 0, y: 0, radius: 2 }, color: "blue", group: 0, item: 0 },
    { role: "point", shape: { kind: "circle", x: 10, y: 10, radius: 2 }, color: "blue", group: 0, item: 1 },
    {
      role: "line",
      shape: {
        kind: "line",
        points: [
          { x: 0, y: 5 },
          { x: 10, y: 5 },
        ],
      },
      color: "red",
      group: 1,
    },
  ];
  const scene = chartWebGlScene({
    ...base,
    marks: points,
    paintOf: (mark) => (mark.color === "red" ? paints.red : { key: "blue", fill: blue, radius: 0 }),
  });
  expect(scene.batches.map((batch) => batch.paint)).toEqual([red, blue, red]);
});

test("a mark without a paint (a quiet point at rest) is left out; a box's corners follow its radius", () => {
  const scene = chartWebGlScene({
    ...base,
    marks: [bar(0, "red", 0), bar(10, "blue", 1)],
    paintOf: (mark) => (mark.color === "red" ? undefined : { key: "round", fill: blue, radius: 5 }),
  });
  expect(scene.batches).toHaveLength(1);
  expect(scene.batches[0]!.vertices.length).toBeGreaterThan(6 * 3);
});
