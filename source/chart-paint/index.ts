import type { ChartGradient, ChartGradientLine } from "@sharadox/graphical-user-interface-web-library/chart-paint/type";

/** Each side a `to …` direction names, as the angle it points to. */
const SIDES: Record<string, [number, number]> = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };

/** Each unit an angle can be given in, as degrees. */
const UNITS: Record<string, number> = { deg: 1, turn: 360, rad: 180 / Math.PI, grad: 0.9 };

/** A function's arguments: split at its own commas, never at those inside a nested function. */
function argumentsOf(inside: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < inside.length; index++) {
    const character = inside[index];
    if (character === "(") depth++;
    else if (character === ")") depth--;
    else if (character === "," && depth === 0) {
      parts.push(inside.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(inside.slice(start).trim());
  return parts;
}

/** A direction as an angle in degrees (0 up, clockwise), or undefined when it is a color stop instead. */
function angleOf(part: string): number | undefined {
  const angle = /^(-?[\d.]+)(deg|turn|rad|grad)$/.exec(part);
  if (angle) return Number(angle[1]) * UNITS[angle[2]!]!;
  if (!part.startsWith("to ")) return undefined;
  const [x, y] = part
    .slice(3)
    .trim()
    .split(/\s+/)
    .reduce(([sumX, sumY], side) => [sumX + SIDES[side]![0], sumY + SIDES[side]![1]], [0, 0]);
  return ((((Math.atan2(x, -y) * 180) / Math.PI) % 360) + 360) % 360;
}

/**
 * A CSS linear gradient (a gradient color's paint, as the browser computed it) as its angle (degrees, 0 up, clockwise)
 * and its stops, each at its offset (0 to 1; spread evenly where none is given), for an SVG `linearGradient`; none for
 * anything else or fewer than two stops.
 *
 * @example
 * parseGradient("linear-gradient(90deg, rgb(220 38 38), rgb(37 99 235))");
 * // { angle: 90, stops: [{ color: "rgb(220 38 38)", offset: 0 }, { color: "rgb(37 99 235)", offset: 1 }] }
 */
export function parseGradient(value: string): ChartGradient | undefined {
  const match = /^linear-gradient\((.*)\)$/.exec(value.trim());
  if (!match) return undefined;
  const parts = argumentsOf(match[1]!);
  const given = angleOf(parts[0]!);
  const colors = given === undefined ? parts : parts.slice(1);
  if (colors.length < 2) return undefined;
  const stops = colors.map((stop, index) => {
    const placed = /^(.*\S)\s+(-?[\d.]+)%$/.exec(stop);
    return placed
      ? { color: placed[1]!, offset: Number(placed[2]) / 100 }
      : { color: stop, offset: index / (colors.length - 1) };
  });
  return { angle: given ?? 180, stops };
}

/**
 * The line a gradient at an angle runs along across a drawing, as CSS draws it: through the middle, long enough that
 * its ends' perpendiculars reach the corners (for an SVG `linearGradient` in the drawing's own units).
 *
 * @example
 * gradientLine(90, 200, 100); // { x1: 0, y1: 50, x2: 200, y2: 50 }
 */
export function gradientLine(angle: number, width: number, height: number): ChartGradientLine {
  const radians = (angle * Math.PI) / 180;
  const x = Math.sin(radians);
  const y = -Math.cos(radians);
  const half = (Math.abs(width * x) + Math.abs(height * y)) / 2;
  const round = (number: number) => Math.round(number * 100) / 100 + 0;
  return {
    x1: round(width / 2 - x * half),
    y1: round(height / 2 - y * half),
    x2: round(width / 2 + x * half),
    y2: round(height / 2 + y * half),
  };
}
