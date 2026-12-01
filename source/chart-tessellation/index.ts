import { areaOutline, pointAt } from "@sharadox/graphical-user-interface-web-library/chart-geometry";
import type {
  ChartPoint,
  ChartSector,
  ChartShape,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** How far, in pixels, the straight steps standing for an arc may stray from it. */
const TOLERANCE = 0.1;
/** The fewest and the most straight steps standing for a whole circle. */
const FEWEST_STEPS = 12;
const MOST_STEPS = 256;

/** How many straight steps stand for a whole circle of a radius, each straying at most `TOLERANCE` from it. */
const circleSteps = (radius: number) =>
  radius <= TOLERANCE
    ? FEWEST_STEPS
    : Math.min(MOST_STEPS, Math.max(FEWEST_STEPS, Math.ceil(Math.PI / Math.acos(1 - TOLERANCE / radius))));
/** The longest a corner's miter may reach, as a share of the stroke's half thickness. */
const MITER_LIMIT = 4;

/**
 * The points of an arc around a center, from an angle to another (0 at the top, clockwise), ends included, in as many
 * steps as an arc of radius `fineness` needs.
 */
function arc(center: ChartPoint, radius: number, from: number, to: number, fineness = radius): ChartPoint[] {
  const steps = Math.max(1, Math.ceil((Math.abs(to - from) / (2 * Math.PI)) * circleSteps(fineness)));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + ((to - from) * step) / steps;
    return { x: center.x + radius * Math.sin(angle), y: center.y - radius * Math.cos(angle) };
  });
}

/** Triangles fanning out from a point to each side of a convex outline. */
function fan(center: ChartPoint, outline: readonly ChartPoint[], closed: boolean): number[] {
  const triangles: number[] = [];
  const count = closed ? outline.length : outline.length - 1;
  for (let index = 0; index < count; index++) {
    const [a, b] = [outline[index]!, outline[(index + 1) % outline.length]!];
    triangles.push(center.x, center.y, a.x, a.y, b.x, b.y);
  }
  return triangles;
}

/** Triangles between two lines of as many points each, side by side. */
function strip(one: readonly ChartPoint[], other: readonly ChartPoint[]): number[] {
  const triangles: number[] = [];
  for (let index = 0; index + 1 < one.length; index++) {
    const [a, b, c, d] = [one[index]!, one[index + 1]!, other[index + 1]!, other[index]!];
    triangles.push(a.x, a.y, b.x, b.y, c.x, c.y, a.x, a.y, c.x, c.y, d.x, d.y);
  }
  return triangles;
}

/** A slice's outer arc and its inner one (or its center), in the same order. */
function sectorArcs({ x, y, inner, outer, from, to }: ChartSector): [ChartPoint[], ChartPoint[]] {
  const outside = arc({ x, y }, outer, from, to);
  return [outside, inner > 0 ? arc({ x, y }, inner, from, to, outer) : outside.map(() => ({ x, y }))];
}

/**
 * A shape's outline, as a polygon (a line's: its points): a box's corners rounded with a radius never more than half
 * its smaller side (fully round ends on a thin bar, round corners and straight sides on a wide one: never an oval).
 *
 * @example
 * shapeOutline({ kind: "rectangle", x: 0, y: 0, width: 4, height: 100 }, 24); // round ends of radius 2
 */
export function shapeOutline(shape: ChartShape, radius = 0): ChartPoint[] {
  switch (shape.kind) {
    case "rectangle": {
      const { x, y, width, height } = shape;
      if (width <= 0 || height <= 0) return [];
      const round = Math.min(Math.max(0, radius), width / 2, height / 2);
      const corner = (cx: number, cy: number, from: number) =>
        round > 0 ? arc({ x: cx, y: cy }, round, from, from + Math.PI / 2) : [pointAt({ x: cx, y: cy }, 0, 0)];
      return [
        ...corner(x + round, y + round, -Math.PI / 2),
        ...corner(x + width - round, y + round, 0),
        ...corner(x + width - round, y + height - round, Math.PI / 2),
        ...corner(x + round, y + height - round, Math.PI),
      ];
    }
    case "circle":
      return arc(shape, shape.radius, 0, 2 * Math.PI).slice(0, -1);
    case "sector": {
      const [outside, inside] = sectorArcs(shape);
      return shape.inner > 0 ? [...outside, ...inside.reverse()] : [{ x: shape.x, y: shape.y }, ...outside];
    }
    case "area":
      return areaOutline(shape);
    case "line":
      return [...shape.points];
  }
}

/**
 * The triangles covering a shape's inside, as x and y pairs, three per triangle (for the graphics card): a box with
 * its corners rounded as `shapeOutline` says, a circle, a slice (around its hole in a donut), the area between a line
 * and its baseline. A line has no inside: it is stroked (`strokeTriangles`).
 *
 * @example
 * fillTriangles({ kind: "rectangle", x: 0, y: 0, width: 10, height: 10 }); // two triangles' worth (four corners)
 */
export function fillTriangles(shape: ChartShape, radius = 0): number[] {
  switch (shape.kind) {
    case "rectangle":
    case "circle": {
      const outline = shapeOutline(shape, radius);
      if (outline.length === 0) return [];
      const center =
        shape.kind === "circle"
          ? { x: shape.x, y: shape.y }
          : { x: shape.x + shape.width / 2, y: shape.y + shape.height / 2 };
      return fan(center, outline, true);
    }
    case "sector":
      return strip(...sectorArcs(shape));
    case "area": {
      // Between each two points and the baseline; where the line crosses the baseline, a triangle on each side of
      // the crossing (as SVG fills it), never the twisted quad between.
      const { points, baseline, along } = shape;
      const level = (point: ChartPoint) => (along === "x" ? point.y : point.x) - baseline;
      const down = (point: ChartPoint) => (along === "x" ? { x: point.x, y: baseline } : { x: baseline, y: point.y });
      const triangles: number[] = [];
      for (let index = 0; index + 1 < points.length; index++) {
        const [a, b] = [points[index]!, points[index + 1]!];
        const [from, to] = [level(a), level(b)];
        if (from * to >= 0) {
          triangles.push(...strip([a, b], [down(a), down(b)]));
          continue;
        }
        const share = from / (from - to);
        const crossing = down({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
        triangles.push(a.x, a.y, crossing.x, crossing.y, down(a).x, down(a).y);
        triangles.push(b.x, b.y, crossing.x, crossing.y, down(b).x, down(b).y);
      }
      return triangles;
    }
    case "line":
      return [];
  }
}

/**
 * The triangles of a stroke along points, `thickness` across and centered on them: closed (an outline), a band
 * mitered at its corners; open (a line), each segment a band with round joins and round ends, as SVG draws a line
 * with round joins and caps.
 *
 * @example
 * strokeTriangles([{ x: 0, y: 0 }, { x: 100, y: 0 }], 4, false); // a 4-thick line with round ends
 */
export function strokeTriangles(points: readonly ChartPoint[], thickness: number, closed: boolean): number[] {
  const half = thickness / 2;
  if (half <= 0 || points.length === 0) return [];
  if (closed) {
    const distinct = points.filter((point, index) => {
      const next = points[(index + 1) % points.length]!;
      return point.x !== next.x || point.y !== next.y;
    });
    if (distinct.length < 3) return [];
    const normal = (a: ChartPoint, b: ChartPoint) => {
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      return { x: (a.y - b.y) / length, y: (b.x - a.x) / length };
    };
    const outer: ChartPoint[] = [];
    const inner: ChartPoint[] = [];
    distinct.forEach((point, index) => {
      const before = normal(distinct[(index - 1 + distinct.length) % distinct.length]!, point);
      const after = normal(point, distinct[(index + 1) % distinct.length]!);
      const sum = { x: before.x + after.x, y: before.y + after.y };
      const length = Math.hypot(sum.x, sum.y) || 1;
      const miter = { x: sum.x / length, y: sum.y / length };
      const reach = Math.min(half * MITER_LIMIT, half / Math.max(1e-6, miter.x * after.x + miter.y * after.y));
      outer.push({ x: point.x + miter.x * reach, y: point.y + miter.y * reach });
      inner.push({ x: point.x - miter.x * reach, y: point.y - miter.y * reach });
    });
    return strip([...outer, outer[0]!], [...inner, inner[0]!]);
  }
  const triangles = segmentTriangles(points, thickness);
  for (const point of points) triangles.push(...fan(point, arc(point, half, 0, 2 * Math.PI), false));
  return triangles;
}

/**
 * The triangles of a line's segments alone, `thickness` across and centered on them, without their joins and ends (the
 * graphics card draws those as round points; `strokeTriangles` makes them of triangles too).
 *
 * @example
 * segmentTriangles([{ x: 0, y: 0 }, { x: 100, y: 0 }], 4); // a 100 by 4 band
 */
export function segmentTriangles(points: readonly ChartPoint[], thickness: number): number[] {
  const half = thickness / 2;
  const triangles: number[] = [];
  for (let index = 0; index + 1 < points.length; index++) {
    const [a, b] = [points[index]!, points[index + 1]!];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const across = { x: ((a.y - b.y) / length) * half, y: ((b.x - a.x) / length) * half };
    triangles.push(
      ...strip(
        [
          { x: a.x + across.x, y: a.y + across.y },
          { x: b.x + across.x, y: b.y + across.y },
        ],
        [
          { x: a.x - across.x, y: a.y - across.y },
          { x: b.x - across.x, y: b.y - across.y },
        ],
      ),
    );
  }
  return triangles;
}
