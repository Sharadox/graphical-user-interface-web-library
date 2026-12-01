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
 * for a color per breakpoint), cycling; a piece's own color takes index's place (as neutral as a black or a brand,
 * index would look the same as it). On the piece's fill (`filled`), where its own color and index could vanish, the
 * first is the text on the fill (`inherit`), then the palette without the fill's color or index.
 *
 * @example
 * chartColors("red", [undefined, undefined, "brand"]); // ["red", "blue", "brand"]
 * chartColors("red", [undefined, undefined], { filled: true }); // ["inherit", "blue"]
 */
export function chartColors(
  own: unknown,
  given: readonly (string | undefined)[],
  { filled = false }: { filled?: boolean } = {},
): string[] {
  const first = typeof own === "string" ? own : "index";
  const cycle = filled
    ? ["inherit", ...CHART_PALETTE.filter((color) => color !== first && color !== "index")]
    : [first, ...CHART_PALETTE.filter((color) => color !== first && color !== "index")];
  return given.map((color, index) => color ?? cycle[index % cycle.length]!);
}
