import jsQR from "jsqr";
import { expect, test } from "vitest";
import {
  centerHole,
  QR_CORNER_RADII,
  qrMatrix,
  qrModules,
  qrOutlinePath,
  qrOutlines,
} from "@sharadox/graphical-user-interface-web-library/qr-code-matrix";
import {
  insidePolygons,
  pathPolygons,
  rasterizePath,
} from "@sharadox/graphical-user-interface-web-library/test-fixture/path-raster";

/** A matrix as a camera would see it: dark on light, 4 pixels a module, inside a 4-module quiet zone; then read. */
function decode(matrix: boolean[][]): string | undefined {
  const scale = 4;
  const side = (matrix.length + 8) * scale;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  matrix.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (!dark) return;
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) {
          const index = (((y + 4) * scale + dy) * side + (x + 4) * scale + dx) * 4;
          pixels.fill(0, index, index + 3);
        }
    }),
  );
  return jsQR(pixels, side, side, { inversionAttempts: "dontInvert" })?.data;
}

test("any value becomes a square matrix a reader reads back, at every error correction level", () => {
  for (const level of ["low", "medium", "quartile", "high"] as const) {
    const matrix = qrMatrix("https://sharadox.com/en/contact?from=qr", level);
    expect(matrix.length).toBeGreaterThanOrEqual(21);
    expect(matrix.every((row) => row.length === matrix.length)).toBe(true);
    expect(decode(matrix), level).toBe("https://sharadox.com/en/contact?from=qr");
  }
  // More correction takes more modules.
  const text = "A longer value that needs more room to be corrected well.";
  expect(qrMatrix(text, "high").length).toBeGreaterThan(qrMatrix(text, "low").length);
  // Medium by default.
  expect(qrMatrix(text)).toEqual(qrMatrix(text, "medium"));
});

test("any text, accents and symbols too", () => {
  expect(decode(qrMatrix("Olá, Almancil"))).toBe("Olá, Almancil");
});

/** The path drawn as a camera would see it (8 pixels a module, a 4-module quiet zone), then read. */
function decodePath(path: string, size: number): string | undefined {
  const scale = 8;
  const side = size + 8;
  return jsQR(rasterizePath(path, side, scale, -4), side * scale, side * scale, { inversionAttempts: "dontInvert" })
    ?.data;
}

/** Whether each module's middle is inside the path: what it draws, module by module. */
function drawn(path: string, size: number): boolean[][] {
  const polygons = pathPolygons(path);
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (__, x) => insidePolygons(polygons, [x + 0.5, y + 0.5])),
  );
}

const cells = (...rows: string[]) => rows.map((row) => [...row].map((cell) => cell === "#"));

test("each corner style's radius, in modules: square none, rounded a quarter, circle a half", () => {
  expect(QR_CORNER_RADII).toEqual({ square: 0, rounded: 0.25, circle: 0.5 });
});

test("touching modules make one shape, traced clockwise; only its outside corners are convex", () => {
  // An L of three modules: one outline, six corners, the inside one concave.
  const [outline, ...others] = qrOutlines(cells("#.", "##"));
  expect(others).toEqual([]);
  expect(outline).toEqual([
    { x: 0, y: 0, convex: true },
    { x: 1, y: 0, convex: true },
    { x: 1, y: 1, convex: false },
    { x: 2, y: 1, convex: true },
    { x: 2, y: 2, convex: true },
    { x: 0, y: 2, convex: true },
  ]);
  // Modules touching only at a corner stay apart.
  expect(qrOutlines(cells("#.", ".#"))).toHaveLength(2);
  expect(qrOutlines(cells(".#", "#."))).toHaveLength(2);
  // A ring: its outside, and its hole the other way round, every corner of the hole concave.
  const [outside, hole] = qrOutlines(cells("###", "#.#", "###"));
  expect(outside!.every((corner) => corner.convex)).toBe(true);
  expect(hole).toEqual([
    { x: 1, y: 1, convex: false },
    { x: 1, y: 2, convex: false },
    { x: 2, y: 2, convex: false },
    { x: 2, y: 1, convex: false },
  ]);
  expect(qrOutlines(cells("..", ".."))).toEqual([]);
});

test("the path rounds only the outside corners, by the radius; square has no arcs", () => {
  const outlines = qrOutlines(cells("#.", "##"));
  expect(qrOutlinePath(outlines, 0)).toBe("M0 0L1 0L1 1L2 1L2 2L0 2Z");
  const rounded = qrOutlinePath(outlines, 0.25);
  expect(rounded.match(/A/g)).toHaveLength(5);
  expect(rounded).toMatch(/L1 1L/);
  expect(rounded).toMatch(/^M0 0\.25A0\.25 0\.25 0 0 1 0\.25 0L/);
  // A lone module on circle: a whole circle.
  const circle = qrOutlinePath(qrOutlines(cells("#")), 0.5);
  expect(circle).toBe("M0 0.5A0.5 0.5 0 0 1 0.5 0A0.5 0.5 0 0 1 1 0.5A0.5 0.5 0 0 1 0.5 1A0.5 0.5 0 0 1 0 0.5Z");
});

test("no gaps where modules touch: inside every dark module, outside every light one, in every corner style", () => {
  const matrix = qrMatrix("Sharadox");
  for (const radius of Object.values(QR_CORNER_RADII))
    expect(drawn(qrOutlinePath(qrOutlines(matrix), radius), matrix.length), String(radius)).toEqual(matrix);
  // Where two modules meet, the shape goes on.
  const pair = pathPolygons(qrOutlinePath(qrOutlines(cells("##")), 0.5));
  expect(insidePolygons(pair, [1, 0.5])).toBe(true);
  expect(insidePolygons(pair, [0.02, 0.02])).toBe(false);
});

test("a reader reads it in every corner style", () => {
  const value = "https://sharadox.com/en/contact?from=qr";
  const matrix = qrMatrix(value);
  for (const [style, radius] of Object.entries(QR_CORNER_RADII))
    expect(decodePath(qrOutlinePath(qrOutlines(matrix), radius), matrix.length), style).toBe(value);
});

test("a hole in the middle for a logo: its modules are left out, and with high correction the code still reads", () => {
  const value = "https://sharadox.com";
  const matrix = qrMatrix(value, "high");
  const hole = centerHole(matrix.length);
  expect(hole.start * 2 + hole.size).toBe(matrix.length);
  expect(hole.size).toBeGreaterThan(0);
  const holed = qrModules(matrix, hole);
  for (let y = hole.start; y < hole.start + hole.size; y++)
    for (let x = hole.start; x < hole.start + hole.size; x++) expect(holed[y]![x]).toBe(false);
  expect(holed[0]).toEqual(matrix[0]);
  expect(qrModules(matrix)).toEqual(matrix);
  expect(decode(holed)).toBe(value);
  for (const radius of Object.values(QR_CORNER_RADII))
    expect(decodePath(qrOutlinePath(qrOutlines(holed), radius), matrix.length)).toBe(value);
});

test("the hole is centered and about a fifth of the side, odd on an odd side", () => {
  expect(centerHole(21)).toEqual({ start: 8, size: 5 });
  expect(centerHole(25)).toEqual({ start: 10, size: 5 });
  expect(centerHole(29)).toEqual({ start: 11, size: 7 });
});
