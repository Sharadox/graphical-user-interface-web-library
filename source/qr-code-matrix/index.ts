import { encode } from "uqr";
import type {
  CenterHole,
  ErrorCorrection,
  QrOutline,
  QrOutlineCorner,
} from "@sharadox/graphical-user-interface-web-library/qr-code-matrix/type";

const LEVELS = { low: "L", medium: "M", quartile: "Q", high: "H" } as const;

/**
 * A value's QR code as a square matrix of modules (`true` dark), without its quiet zone; any text (UTF-8).
 *
 * @example
 * qrMatrix("https://sharadox.com", "high").length; // 29
 */
export function qrMatrix(value: string, errorCorrection: ErrorCorrection = "medium"): boolean[][] {
  return encode(value, { ecc: LEVELS[errorCorrection], border: 0 }).data;
}

/**
 * The square left out in the middle of a code `size` modules wide, for a logo: about a fifth of its side, odd on an
 * odd side so it sits exactly in the middle.
 *
 * @example
 * centerHole(21); // { start: 8, size: 5 }
 */
export function centerHole(size: number): CenterHole {
  const rounded = Math.round(size / 5);
  const hole = rounded % 2 === size % 2 ? rounded : rounded + 1;
  return { start: (size - hole) / 2, size: hole };
}

/**
 * Each corner style's corner radius, in modules: `square` none, `rounded` a quarter (rounded squares), `circle` a half
 * (round line ends, a lone module a circle). Only a shape's outside corners take it.
 *
 * @example
 * qrOutlinePath(qrOutlines(matrix), QR_CORNER_RADII.circle);
 */
export const QR_CORNER_RADII = { square: 0, rounded: 0.25, circle: 0.5 } as const;

/**
 * The modules drawn: the matrix's dark ones, without those in a hole.
 *
 * @example
 * qrModules(matrix, centerHole(matrix.length));
 */
export function qrModules(matrix: boolean[][], hole?: CenterHole): boolean[][] {
  const inside = (x: number, y: number) =>
    hole !== undefined &&
    x >= hole.start &&
    x < hole.start + hole.size &&
    y >= hole.start &&
    y < hole.start + hole.size;
  return matrix.map((row, y) => row.map((module, x) => module && !inside(x, y)));
}

/** A point of the grid, as a key. */
const key = (x: number, y: number) => `${x} ${y}`;

/**
 * The outlines of the shapes the dark modules make, touching modules merged into one (modules touching only at a
 * corner stay apart): each a closed list of its corners, traced with the dark on the right (clockwise on screen around
 * a shape, the other way round a hole in it), from its top left corner, each corner `convex` where the shape turns
 * outward (an outside corner) and not where it turns inward.
 *
 * @example
 * qrOutlines([[true, false], [true, true]]); // one outline: six corners, the inside one at (1, 1) not convex
 */
export function qrOutlines(modules: boolean[][]): QrOutline[] {
  const dark = (x: number, y: number) => modules[y]?.[x] === true;
  // Each side of a dark module along a light one, as a step with the dark on its right, from the point it starts at.
  const steps = new Map<string, [number, number][]>();
  const order: [number, number, number, number][] = [];
  const add = (x: number, y: number, dx: number, dy: number) => {
    order.push([x, y, dx, dy]);
    steps.set(key(x, y), [...(steps.get(key(x, y)) ?? []), [dx, dy]]);
  };
  modules.forEach((row, y) =>
    row.forEach((module, x) => {
      if (!module) return;
      if (!dark(x, y - 1)) add(x, y, 1, 0);
      if (!dark(x + 1, y)) add(x + 1, y, 0, 1);
      if (!dark(x, y + 1)) add(x + 1, y + 1, -1, 0);
      if (!dark(x - 1, y)) add(x, y + 1, 0, -1);
    }),
  );
  const used = new Set<string>();
  const outlines: QrOutline[] = [];
  for (const [startX, startY, startDx, startDy] of order) {
    if (used.has(`${key(startX, startY)} ${startDx} ${startDy}`)) continue;
    const corners: QrOutlineCorner[] = [];
    let [x, y, dx, dy] = [startX, startY, startDx, startDy];
    do {
      used.add(`${key(x, y)} ${dx} ${dy}`);
      x += dx;
      y += dy;
      // Where two ways go on (modules touching at a corner), the right turn keeps each module's shape its own.
      const ways = steps.get(key(x, y))!;
      const right = ways.find(([wx, wy]) => wx === -dy && wy === dx);
      const [nextDx, nextDy] = right ?? ways.find(([wx, wy]) => wx === dx && wy === dy) ?? ways[0]!;
      if (nextDx !== dx || nextDy !== dy) corners.push({ x, y, convex: right !== undefined });
      [dx, dy] = [nextDx, nextDy];
    } while (x !== startX || y !== startY || dx !== startDx || dy !== startDy);
    // From the top left corner.
    const first = corners.reduce(
      (best, corner, index) =>
        corner.y < corners[best]!.y || (corner.y === corners[best]!.y && corner.x < corners[best]!.x) ? index : best,
      0,
    );
    outlines.push([...corners.slice(first), ...corners.slice(0, first)]);
  }
  return outlines;
}

/** A number short enough for a path. */
const short = (number: number) => String(Number(number.toFixed(4)));

/**
 * The outlines as SVG path data to fill (nonzero: holes run the other way round), each outside corner rounded by an
 * arc of `radius` modules (`QR_CORNER_RADII`), each inside corner sharp.
 *
 * @example
 * qrOutlinePath(qrOutlines([[true]]), 0); // "M0 0L1 0L1 1L0 1Z"
 */
export function qrOutlinePath(outlines: readonly QrOutline[], radius: number): string {
  return outlines
    .map((corners) => {
      const count = corners.length;
      // Each corner's way in and out, and where its curve starts and ends (the corner itself when it is sharp).
      const ends = corners.map((corner, index) => {
        const before = corners[(index + count - 1) % count]!;
        const after = corners[(index + 1) % count]!;
        const cut = corner.convex ? radius : 0;
        const inward = { x: Math.sign(corner.x - before.x), y: Math.sign(corner.y - before.y) };
        const outward = { x: Math.sign(after.x - corner.x), y: Math.sign(after.y - corner.y) };
        return {
          entry: `${short(corner.x - inward.x * cut)} ${short(corner.y - inward.y * cut)}`,
          exit: `${short(corner.x + outward.x * cut)} ${short(corner.y + outward.y * cut)}`,
          cut,
        };
      });
      let path = `M${ends[0]!.entry}`;
      let at = ends[0]!.entry;
      for (const { entry, exit, cut } of ends) {
        if (entry !== at) path += `L${entry}`;
        if (cut > 0) path += `A${short(cut)} ${short(cut)} 0 0 1 ${exit}`;
        at = exit;
      }
      return `${path}Z`;
    })
    .join("");
}
