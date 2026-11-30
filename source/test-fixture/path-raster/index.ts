/** A point of a path, in its own units. */
type Point = [number, number];

/** How many straight steps stand for an arc. */
const ARC_STEPS = 16;

/** The points along a circular arc (SVG's `A r r 0 large sweep x y`, no rotation) from one point to another. */
function arcPoints(from: Point, to: Point, radius: number, large: boolean, sweep: boolean): Point[] {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const middle: Point = [(x1 + x2) / 2, (y1 + y2) / 2];
  const half = Math.hypot(x2 - x1, y2 - y1) / 2;
  const away = Math.sqrt(Math.max(0, radius * radius - half * half));
  const normal: Point = [-(y2 - y1) / (2 * half), (x2 - x1) / (2 * half)];
  // Of the two centers, the one whose arc turns the way asked, as long as asked.
  for (const side of [1, -1]) {
    const center: Point = [middle[0] + side * away * normal[0], middle[1] + side * away * normal[1]];
    const start = Math.atan2(y1 - center[1], x1 - center[0]);
    let span = Math.atan2(y2 - center[1], x2 - center[0]) - start;
    if (sweep && span < 0) span += 2 * Math.PI;
    if (!sweep && span > 0) span -= 2 * Math.PI;
    if (Math.abs(span) > Math.PI + 1e-9 !== large) continue;
    return Array.from({ length: ARC_STEPS }, (_, step) => {
      const angle = start + (span * (step + 1)) / ARC_STEPS;
      return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)] as Point;
    });
  }
  return [to];
}

/** A path's closed shapes as polygons (absolute `M`, `L`, `H`, `V`, `A` and `Z` only), arcs as straight steps. */
export function pathPolygons(path: string): Point[][] {
  const polygons: Point[][] = [];
  let current: Point[] = [];
  let at: Point = [0, 0];
  const tokens = path.match(/[MLHVAZ]|-?[\d.]+(?:e-?\d+)?/gi) ?? [];
  let index = 0;
  const number = () => Number(tokens[index++]);
  while (index < tokens.length) {
    const command = tokens[index++]!;
    if (command === "M") {
      if (current.length > 0) polygons.push(current);
      at = [number(), number()];
      current = [at];
    } else if (command === "L") {
      at = [number(), number()];
      current.push(at);
    } else if (command === "H") {
      at = [number(), at[1]];
      current.push(at);
    } else if (command === "V") {
      at = [at[0], number()];
      current.push(at);
    } else if (command === "A") {
      const radius = number();
      index += 2;
      const large = number() === 1;
      const sweep = number() === 1;
      const to: Point = [number(), number()];
      current.push(...arcPoints(at, to, radius, large, sweep));
      at = to;
    } else if (command === "Z") {
      polygons.push(current);
      current = [];
    }
  }
  if (current.length > 0) polygons.push(current);
  return polygons;
}

/** Where a horizontal line crosses a set of polygons' edges, left to right, each with its winding (+1 down, −1 up). */
function crossings(polygons: Point[][], y: number): [number, number][] {
  const found: [number, number][] = [];
  for (const polygon of polygons)
    polygon.forEach(([x1, y1], index) => {
      const [x2, y2] = polygon[(index + 1) % polygon.length]!;
      if (y1 <= y === y2 <= y) return;
      found.push([x1 + ((y - y1) / (y2 - y1)) * (x2 - x1), y2 > y1 ? 1 : -1]);
    });
  return found.sort(([first], [second]) => first - second);
}

/** Whether a point is inside a set of polygons, by the nonzero rule (SVG's default fill rule). */
export function insidePolygons(polygons: Point[][], [x, y]: Point): boolean {
  let winding = 0;
  for (const [at, turn] of crossings(polygons, y)) if (at < x) winding += turn;
  return winding !== 0;
}

/**
 * A path filled dark on light as RGBA pixels (`scale` a unit), `side` units wide from `origin`, as a camera would see
 * it: for a QR reader.
 *
 * @example
 * jsQR(rasterizePath(d, 29, 8, -4), side * 8, side * 8);
 */
export function rasterizePath(path: string, side: number, scale: number, origin = 0): Uint8ClampedArray {
  const polygons = pathPolygons(path);
  const pixels = side * scale;
  const data = new Uint8ClampedArray(pixels * pixels * 4).fill(255);
  for (let y = 0; y < pixels; y++) {
    const row = crossings(polygons, origin + (y + 0.5) / scale);
    let winding = 0;
    let next = 0;
    for (let x = 0; x < pixels; x++) {
      const at = origin + (x + 0.5) / scale;
      while (next < row.length && row[next]![0] < at) winding += row[next++]![1];
      if (winding === 0) continue;
      const index = (y * pixels + x) * 4;
      data.fill(0, index, index + 3);
    }
  }
  return data;
}
