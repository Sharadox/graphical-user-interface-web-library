import jsQR from "jsqr";
import { expect, test } from "vitest";
import {
  centerHole,
  parseRuns,
  qrMatrix,
  qrPaths,
} from "@sharadox/graphical-user-interface-web-library/qr-code-matrix";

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

test("the paths draw exactly the dark modules: runs along each row, and one dot each", () => {
  const matrix = qrMatrix("Sharadox");
  const { runs, dots } = qrPaths(matrix);
  expect(parseRuns(runs, matrix.length)).toEqual(matrix);
  const darkModules = matrix.flat().filter(Boolean).length;
  expect(dots.match(/M/g)).toHaveLength(darkModules);
  expect(dots).toMatch(/^M\d+ \d+h0/);
  // A run from module x to x + n − 1 along row y (the stroke's caps reach each end's edge).
  expect(runs).toMatch(/^M0 0h6/);
});

test("a hole in the middle for a logo: its modules are left out, and with high correction the code still reads", () => {
  const value = "https://sharadox.com";
  const matrix = qrMatrix(value, "high");
  const hole = centerHole(matrix.length);
  expect(hole.start * 2 + hole.size).toBe(matrix.length);
  expect(hole.size).toBeGreaterThan(0);
  const holed = parseRuns(qrPaths(matrix, hole).runs, matrix.length);
  for (let y = hole.start; y < hole.start + hole.size; y++)
    for (let x = hole.start; x < hole.start + hole.size; x++) expect(holed[y]![x]).toBe(false);
  expect(decode(holed)).toBe(value);
  expect(qrPaths(matrix, hole).dots.match(/M/g)!.length).toBe(holed.flat().filter(Boolean).length);
});

test("the hole is centered and about a fifth of the side, odd on an odd side", () => {
  expect(centerHole(21)).toEqual({ start: 8, size: 5 });
  expect(centerHole(25)).toEqual({ start: 10, size: 5 });
  expect(centerHole(29)).toEqual({ start: 11, size: 7 });
});
