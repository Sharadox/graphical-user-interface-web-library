import { encode } from "uqr";
import type {
  CenterHole,
  ErrorCorrection,
  QrPaths,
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

/** Whether a module sits in the hole. */
const inside = (hole: CenterHole | undefined, x: number, y: number) =>
  hole !== undefined && x >= hole.start && x < hole.start + hole.size && y >= hole.start && y < hole.start + hole.size;

/**
 * The dark modules as path data for a 1-wide stroke (see `QrPaths`): the rows' runs (square caps draw squares, round
 * caps rounded ends) and a dot per module (round caps draw circles); a hole's modules are left out.
 *
 * @example
 * const { runs, dots } = qrPaths(qrMatrix("Sharadox"));
 */
export function qrPaths(matrix: boolean[][], hole?: CenterHole): QrPaths {
  const runs: string[] = [];
  const dots: string[] = [];
  matrix.forEach((row, y) => {
    let start: number | undefined;
    row.forEach((module, x) => {
      const dark = module && !inside(hole, x, y);
      if (dark) dots.push(`M${x} ${y}h0`);
      if (dark && start === undefined) start = x;
      const ends = start !== undefined && (!dark || x === row.length - 1);
      if (!ends) return;
      const last = dark ? x : x - 1;
      runs.push(`M${start} ${y}h${last - start!}`);
      start = undefined;
    });
  });
  return { runs: runs.join(""), dots: dots.join("") };
}

/**
 * The matrix a runs path draws, `size` modules wide: what a reader sees.
 *
 * @example
 * parseRuns(qrPaths(matrix).runs, matrix.length); // matrix
 */
export function parseRuns(runs: string, size: number): boolean[][] {
  const matrix = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  for (const [, x, y, length] of runs.matchAll(/M(\d+) (\d+)h(\d+)/g))
    for (let step = 0; step <= Number(length); step++) matrix[Number(y)]![Number(x) + step] = true;
  return matrix;
}
