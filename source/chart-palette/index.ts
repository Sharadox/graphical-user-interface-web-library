/**
 * The order charts color their series and slices in when none is given, after the piece's own color: index, blue,
 * green, yellow, red, magenta, cyan, then again.
 *
 * @example
 * CHART_PALETTE[1]; // "blue"
 */
export const CHART_PALETTE = ["index", "blue", "green", "yellow", "red", "magenta", "cyan"] as const;

/**
 * Each series' color: its own when given, else the palette in its fixed order, starting from the piece's color (index
 * for a color per breakpoint), cycling.
 *
 * @example
 * chartColors("red", [undefined, undefined, "brand"]); // ["red", "index", "brand"]
 */
export function chartColors(own: unknown, given: readonly (string | undefined)[]): string[] {
  const first = typeof own === "string" ? own : "index";
  const cycle = [first, ...CHART_PALETTE.filter((color) => color !== first)];
  return given.map((color, index) => color ?? cycle[index % cycle.length]!);
}
