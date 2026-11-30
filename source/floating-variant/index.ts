import type { BoxVariant } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/** The variants that draw no box at all: a panel in one of them would float as bare text. */
const BOXLESS: ReadonlySet<unknown> = new Set(["inline"]);

/** A responsive value at one width: the nearest given at or below it. */
function at<Value extends string | number>(value: Responsive<Value> | undefined, width: number): Value | undefined {
  if (typeof value !== "object" || value === null) return value;
  const values = value as Record<string, Value>;
  const below = Object.keys(values)
    .filter((key) => key !== "base" && Number(key) <= width)
    .sort((first, second) => Number(second) - Number(first));
  return below.length > 0 ? values[below[0]!] : values.base;
}

/** The breakpoints a responsive value changes at. */
const widthsOf = (value: unknown) =>
  typeof value === "object" && value !== null ? Object.keys(value).filter((key) => key !== "base") : [];

/**
 * A floating panel's background color (a list, a dialog, a tip's bubble, a notification, a date picker's panel): the
 * `background` color, whose see-through tint sits behind an outlined or transparent panel, at rest too; where the panel
 * is filled, none of its own (its fill is its color's), so per breakpoint the color it has at that width.
 *
 * @example
 * <Box variant={variant} backgroundColor={floatingBackgroundColor({ variant, color })} … />
 */
export function floatingBackgroundColor(look: {
  variant?: Responsive<BoxVariant> | undefined;
  color?: Responsive<string> | undefined;
}): Responsive<string> | undefined {
  const { variant, color } = look;
  if (typeof variant !== "object") return variant === "filled" ? undefined : "background";
  const widths = [...new Set([...widthsOf(variant), ...widthsOf(color)])].map(Number).sort((a, b) => a - b);
  const one = (width: number) => (at(variant, width) === "filled" ? (at(color, width) ?? "index") : "background");
  const values: Record<string, string> = { base: one(0) };
  let last = values.base!;
  for (const width of widths) {
    const each = one(width);
    if (each !== last) values[width] = last = each;
  }
  if (!Object.values(values).includes("background")) return undefined;
  return values as Responsive<string>;
}

/**
 * The variant a floating panel (a list, a date picker's panel, a tip's bubble) takes from its main piece (the field or
 * button that opens it): the same one, except for a piece without a box, inline, or transparent with no background,
 * whose panel would float as bare text: it is outlined. Per breakpoint, each width's variant on its own.
 *
 * @example
 * <Listbox variant={floatingVariant(field)} … /> // an inline select opens an outlined list
 */
export function floatingVariant(look: {
  variant?: Responsive<BoxVariant> | undefined;
  background?: unknown;
}): Responsive<BoxVariant> | undefined {
  const { variant, background } = look;
  const one = (each: BoxVariant): BoxVariant =>
    BOXLESS.has(each) || (each === "transparent" && background === "none") ? "outlined" : each;
  if (typeof variant !== "object") return variant && one(variant);
  return Object.fromEntries(
    Object.entries(variant).map(([width, each]) => [width, one(each as BoxVariant)]),
  ) as Responsive<BoxVariant>;
}
