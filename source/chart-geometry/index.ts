import type {
  ChartArea,
  ChartBounds,
  ChartPoint,
  ChartSector,
  ChartShape,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** A whole turn, in radians. */
const TURN = 2 * Math.PI;

/**
 * A number short enough for a path: two decimals at most (and never -0).
 *
 * @example
 * short(1.23456); // 1.23
 */
export function short(number: number): number {
  return Number(number.toFixed(2)) + 0;
}

/**
 * The point at a radius and an angle from a center: the angle in radians, 0 at the top, growing clockwise.
 *
 * @example
 * pointAt({ x: 10, y: 10 }, 5, Math.PI / 2); // { x: 15, y: 10 }
 */
export function pointAt(center: ChartPoint, radius: number, angle: number): ChartPoint {
  return { x: short(center.x + radius * Math.sin(angle)), y: short(center.y - radius * Math.cos(angle)) };
}

/** An area's outline: from the baseline under its first point, along its points, back to the baseline. */
export function areaOutline({ points, baseline, along }: ChartArea): ChartPoint[] {
  if (points.length === 0) return [];
  const down = (point: ChartPoint) => (along === "x" ? { x: point.x, y: baseline } : { x: baseline, y: point.y });
  return [down(points[0]!), ...points, down(points[points.length - 1]!)];
}

/** A path through points, in order. */
const through = (points: readonly ChartPoint[]) =>
  points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${short(x)} ${short(y)}`).join(" ");

/** A slice's path: its outer arc, then back along its hole's (or to its center); a whole ring as two halves each way. */
function sectorPath({ x, y, inner, outer, from, to }: ChartSector): string {
  const center = { x, y };
  const span = to - from;
  const sweep = span >= 0 ? 1 : 0;
  const point = ({ x: px, y: py }: ChartPoint) => `${px} ${py}`;
  const arc = (radius: number, end: ChartPoint, large: number, turn: number) =>
    `A ${short(radius)} ${short(radius)} 0 ${large} ${turn} ${point(end)}`;
  if (Math.abs(span) >= TURN - 1e-9) {
    const half = from + span / 2;
    const ring = (radius: number, turn: number) =>
      [
        `M ${point(pointAt(center, radius, from))}`,
        arc(radius, pointAt(center, radius, half), 0, turn),
        arc(radius, pointAt(center, radius, from), 0, turn),
        "Z",
      ].join(" ");
    return inner > 0 ? `${ring(outer, sweep)} ${ring(inner, 1 - sweep)}` : ring(outer, sweep);
  }
  const large = Math.abs(span) > Math.PI ? 1 : 0;
  return [
    `M ${point(pointAt(center, outer, from))}`,
    arc(outer, pointAt(center, outer, to), large, sweep),
    ...(inner > 0
      ? [`L ${point(pointAt(center, inner, to))}`, arc(inner, pointAt(center, inner, from), large, 1 - sweep)]
      : [`L ${point(center)}`]),
    "Z",
  ].join(" ");
}

/**
 * A shape's SVG path: a slice's arcs (a whole ring as two halves, its hole two more the other way, for `evenodd`), a
 * line through its points, an area from the baseline along its points and back. A box and a circle draw as
 * themselves: none.
 *
 * @example
 * shapePath({ kind: "line", points: [{ x: 10, y: 20 }, { x: 30, y: 5 }] }); // "M 10 20 L 30 5"
 */
export function shapePath(shape: ChartShape): string {
  switch (shape.kind) {
    case "sector":
      return sectorPath(shape);
    case "line":
      return through(shape.points);
    case "area":
      return shape.points.length === 0 ? "" : `${through(areaOutline(shape))} Z`;
    default:
      return "";
  }
}

/** The box around points. */
function boundsOf(points: readonly ChartPoint[]): ChartBounds {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

/** Whether an angle lies on a slice's sweep, whichever way it turns. */
function onSweep({ from, to }: ChartSector, angle: number): boolean {
  const low = Math.min(from, to);
  const span = Math.abs(to - from);
  if (span >= TURN - 1e-9) return true;
  return (((angle - low) % TURN) + TURN) % TURN <= span + 1e-9;
}

/**
 * The box around a shape: a slice's takes its arcs' ends and the widest points of its arcs.
 *
 * @example
 * shapeBounds({ kind: "circle", x: 10, y: 10, radius: 2 }); // { left: 8, top: 8, right: 12, bottom: 12 }
 */
export function shapeBounds(shape: ChartShape): ChartBounds {
  switch (shape.kind) {
    case "rectangle":
      return { left: shape.x, top: shape.y, right: shape.x + shape.width, bottom: shape.y + shape.height };
    case "circle":
      return {
        left: shape.x - shape.radius,
        top: shape.y - shape.radius,
        right: shape.x + shape.radius,
        bottom: shape.y + shape.radius,
      };
    case "sector": {
      const center = { x: shape.x, y: shape.y };
      const angles = [shape.from, shape.to, ...[0, 1, 2, 3].map((quarter) => (quarter * Math.PI) / 2)].filter((angle) =>
        onSweep(shape, angle),
      );
      return boundsOf([
        ...angles.flatMap((angle) => [pointAt(center, shape.outer, angle), pointAt(center, shape.inner, angle)]),
      ]);
    }
    case "area":
      return boundsOf(areaOutline(shape));
    case "line":
      return boundsOf(shape.points);
  }
}

/**
 * Whether a shape holds a point: inside a box, a circle, or a slice (between its radii, on its sweep). Lines and
 * areas hold none: the pointer finds what is near them instead.
 *
 * @example
 * shapeContains({ kind: "rectangle", x: 0, y: 0, width: 10, height: 5 }, { x: 5, y: 5 }); // true
 */
export function shapeContains(shape: ChartShape, { x, y }: ChartPoint): boolean {
  switch (shape.kind) {
    case "rectangle":
      return x >= shape.x && x <= shape.x + shape.width && y >= shape.y && y <= shape.y + shape.height;
    case "circle":
      return Math.hypot(x - shape.x, y - shape.y) <= shape.radius;
    case "sector": {
      const distance = Math.hypot(x - shape.x, y - shape.y);
      if (distance < shape.inner || distance > shape.outer) return false;
      return onSweep(shape, Math.atan2(x - shape.x, shape.y - y));
    }
    default:
      return false;
  }
}
