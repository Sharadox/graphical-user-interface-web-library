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
const depths = (vertices: Float32Array) => [...vertices].filter((_, index) => index % 4 === 2);

test("bars and slices never overlap: one batch per look, whatever their order", () => {
  const marks = [bar(0, "red", 0), bar(10, "blue", 1), bar(20, "red", 0), bar(30, "blue", 1)];
  const scene = chartWebGlScene({ ...base, marks, paintOf: (mark) => paints[mark.color] });
  expect(scene.batches.map((batch) => batch.paint)).toEqual([red, blue, { color: [0, 0, 0, 1] }]);
  // Two boxes (four triangles from the middle to each side, three vertices of four numbers) per fill batch.
  expect(scene.batches[0]!.vertices.length).toBe(2 * 4 * 3 * 4);
  expect(scene.batches[0]!.mode).toBe("triangles");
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
  // A line's joins are points of its paint, so they part its run from the next mark's triangles.
  expect(scene.batches.map((batch) => [batch.mode, batch.paint])).toEqual([
    ["triangles", red],
    ["points", red],
    ["points", blue],
    ["triangles", red],
    ["points", red],
  ]);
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

test("each mark's triangles are made once and kept in the cache given: only their batches change with their looks", () => {
  const marks = [bar(0, "red", 0)];
  const cache = new WeakMap();
  const options = { ...base, marks, paintOf: (mark: ChartMark) => paints[mark.color], cache };
  const first = chartWebGlScene(options);
  expect(cache.has(marks[0]!)).toBe(true);
  // A kept triangle list is used as it is.
  cache.set(marks[0]!, { radius: 0, lineWidth: 2, inside: [1, 2, 3, 4, 5, 6], outline: [] });
  const second = chartWebGlScene(options);
  expect(second.batches[0]!.vertices.length).toBe(12);
  expect(first.batches[0]!.vertices.length).toBeGreaterThan(12);
  // An outline is kept too, made again only for another width.
  const outlined = { ...options, paintOf: () => paints.blue };
  const once = chartWebGlScene(outlined).batches.at(-1)!.vertices;
  expect([...chartWebGlScene({ ...outlined, kept: new Map() }).batches.at(-1)!.vertices]).toEqual([...once]);
  // A different radius makes them again.
  chartWebGlScene({ ...options, paintOf: () => ({ ...paints.red!, radius: 3 }) });
  expect(cache.get(marks[0]!).radius).toBe(3);
});

test("a batch whose marks and paint are the same as last time is the same array, so it is never uploaded again", () => {
  const marks = [bar(0, "red", 0), bar(10, "blue", 1)];
  const kept = new Map<string, Float32Array>();
  const options = { ...base, marks, paintOf: (mark: ChartMark) => paints[mark.color], kept };
  const first = chartWebGlScene(options);
  const second = chartWebGlScene(options);
  expect(second.batches[0]!.vertices).toBe(first.batches[0]!.vertices);
  // Once a batch is no longer drawn, it is no longer kept.
  chartWebGlScene({ ...options, paintOf: () => paints.red });
  expect(kept.size).toBe(1);
});

test("the mark the pointer or the keyboard is on is drawn again over everything, in its own paint", () => {
  const marks = [bar(0, "red", 0), bar(10, "blue", 1)];
  const scene = chartWebGlScene({
    ...base,
    marks,
    paintOf: () => paints.red,
    overlay: { index: 0, paint: { key: "hover", fill: blue, radius: 0 } },
  });
  const last = scene.batches[scene.batches.length - 1]!;
  expect(last.paint).toEqual(blue);
  const lowest = Math.min(...scene.batches.slice(0, -1).flatMap((batch) => depths(batch.vertices)));
  expect(Math.max(...depths(last.vertices))).toBeLessThan(lowest);
  expect(Math.min(...depths(last.vertices))).toBeGreaterThan(-1);
});

test("another mark reached is another overlay, never the last one's array", () => {
  const marks = [bar(0, "red", 0), bar(10, "blue", 1)];
  const kept = new Map<string, Float32Array>();
  const scene = (index: number) =>
    chartWebGlScene({
      ...base,
      marks,
      paintOf: () => paints.red,
      overlay: { index, paint: { key: "hover", fill: blue, radius: 0 } },
      kept,
    }).batches.at(-1)!.vertices;
  const [first, second] = [scene(0), scene(1)];
  expect(second).not.toBe(first);
  expect(second[0]).not.toBe(first[0]);
});

const point = (x: number, item: number, radius = 2): ChartMark => ({
  role: "point",
  shape: { kind: "circle", x, y: 5, radius },
  color: "blue",
  group: 0,
  item,
});

test("points are drawn by the card as points: one vertex each (center, depth, diameter), outlined in the same batch", () => {
  const scene = chartWebGlScene({ ...base, marks: [point(1, 0), point(9, 1)], paintOf: () => paints.blue });
  expect(scene.batches).toHaveLength(1);
  const [batch] = scene.batches;
  expect(batch!.mode).toBe("points");
  expect(batch!.stroke).toEqual({ color: [0, 0, 0, 1], width: 1 });
  expect([...batch!.vertices].filter((_, index) => index % 4 !== 2)).toEqual([1, 5, 4, 9, 5, 4]);
});

test("a point larger than the card draws points is made of triangles instead", () => {
  const scene = chartWebGlScene({ ...base, marks: [point(1, 0, 40)], paintOf: () => paints.red, largestPoint: 64 });
  expect(scene.batches[0]!.mode).toBe("triangles");
});

test("a line: its segments as triangles, its round joins and ends as points as thick as it, at its own depth", () => {
  const line: ChartMark = {
    role: "line",
    shape: {
      kind: "line",
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 20, y: 5 },
      ],
    },
    color: "red",
    group: 0,
  };
  const scene = chartWebGlScene({ ...base, marks: [line], paintOf: () => paints.red });
  expect(scene.batches.map((batch) => batch.mode)).toEqual(["triangles", "points"]);
  expect(scene.batches[0]!.vertices.length).toBe(2 * 2 * 3 * 4);
  expect([...scene.batches[1]!.vertices].filter((_, index) => index % 4 === 3)).toEqual([2, 2, 2]);
  expect(new Set(scene.batches.flatMap((batch) => depths(batch.vertices))).size).toBe(1);
  // Thicker than the card's points: joins and ends of triangles too, in the one batch.
  const thick = chartWebGlScene({ ...base, marks: [line], paintOf: () => paints.red, largestPoint: 1 });
  expect(thick.batches.map((batch) => batch.mode)).toEqual(["triangles"]);
  expect(thick.batches[0]!.vertices.length).toBeGreaterThan(2 * 2 * 3 * 4);
});
