import type { BoxVariant } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/** The variants that draw no box at all: a panel in one of them would float as bare text. */
const BOXLESS: ReadonlySet<unknown> = new Set(["inline", "no-background"]);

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
