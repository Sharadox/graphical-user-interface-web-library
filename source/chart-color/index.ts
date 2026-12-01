import type { ChartColor } from "@sharadox/graphical-user-interface-web-library/chart-color/type";

/** A channel's number: a percentage of its whole, or the number itself. */
const channel = (part: string, whole: number) =>
  part.endsWith("%") ? (Number(part.slice(0, -1)) / 100) * whole : Number(part);

/** Reads a color the browser can draw (any CSS color) by drawing it once in a single-pixel canvas. */
function drawnColor(value: string): ChartColor | undefined {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return undefined;
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data as unknown as number[];
  return [red! / 255, green! / 255, blue! / 255, alpha! / 255];
}

/**
 * A color as the browser computed it (`rgb()`, `rgba()`, `color(srgb …)`, `transparent`, or any other CSS color,
 * drawn once in a canvas to read it) as red, green, blue and alpha from 0 to 1, for the graphics card; none for
 * nothing.
 *
 * @example
 * parseColor("rgb(255 0 51 / 50%)"); // [1, 0, 0.2, 0.5]
 */
export function parseColor(value: string): ChartColor | undefined {
  const color = value.trim().toLowerCase();
  if (color === "") return undefined;
  if (color === "transparent") return [0, 0, 0, 0];
  const match = /^(rgba?|color)\((.*)\)$/.exec(color);
  if (match) {
    const [kind, inside] = [match[1]!, match[2]!];
    const parts = inside
      .replace(/^srgb\s+/, "")
      .split(/[\s,/]+/)
      .filter(Boolean);
    const whole = kind === "color" ? 1 : 255;
    if (kind !== "color" || inside.startsWith("srgb")) {
      const [red, green, blue] = parts.slice(0, 3).map((part) => channel(part, whole) / whole);
      const alpha = parts[3] === undefined ? 1 : channel(parts[3], 1);
      return [red!, green!, blue!, alpha];
    }
  }
  return drawnColor(color);
}
