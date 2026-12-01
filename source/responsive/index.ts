import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/**
 * The attributes that carry a value, or a value per breakpoint, to the interface's style sheet: `data-size` for every
 * width, `data-size-960` from 960 pixels wide. `fallback` is the base when none is given.
 *
 * @example
 * responsiveAttributes("data-size", { base: "small", 960: "large" }); // { "data-size": "small", "data-size-960": "large" }
 */
export function responsiveAttributes<Value extends string | number>(
  name: string,
  value: Responsive<Value> | undefined,
  fallback?: Value,
): Record<string, string> {
  const attributes: Record<string, string> = {};
  if (value === undefined || typeof value !== "object") {
    const base = value ?? fallback;
    if (base !== undefined) attributes[name] = String(base);
    return attributes;
  }
  const { base = fallback, ...breakpoints } = value;
  if (base !== undefined) attributes[name] = String(base);
  for (const width of Object.keys(breakpoints).sort((first, second) => Number(first) - Number(second)))
    attributes[`${name}-${width}`] = String(breakpoints[Number(width)]);
  return attributes;
}

/**
 * A value, or each of its values per breakpoint, turned into another (an orientation into a box's direction).
 *
 * @example
 * responsiveMap({ base: "vertical", 640: "horizontal" }, (each) => (each === "vertical" ? "top-to-bottom" : "left-to-right"));
 * // { base: "top-to-bottom", 640: "left-to-right" }
 */
export function responsiveMap<Value extends string | number, Result extends string | number>(
  value: Responsive<Value>,
  each: (value: Value) => Result,
): Responsive<Result> {
  if (typeof value !== "object") return each(value);
  return Object.fromEntries(
    Object.entries(value).map(([width, one]) => [width, each(one as Value)]),
  ) as Responsive<Result>;
}

/** A free value's custom properties on its element, and the attributes that mark which breakpoints it sets. */
export interface ResponsiveProperties {
  /** `--<name>-base` (always), and `--<name>-<width>` for each breakpoint given. */
  style: Record<string, string>;
  /** `data-<name>-<width>` for each breakpoint given, which the interface's style sheet switches to from its width. */
  attributes: Record<string, string>;
}

/**
 * A free value (a track list, a length, an aspect ratio: anything an attribute's fixed values can't hold), or a value
 * per breakpoint, as custom properties on its element: `--<name>-base` always (the fallback when no base is given, so
 * an element never takes its parent's), `--<name>-<width>` and the attribute `data-<name>-<width>` per breakpoint. The
 * piece's style reads `--<name>: var(--<name>-base)`; the interface's style sheet replaces it with the breakpoint's from
 * its width, for every name in `RESPONSIVE_PROPERTIES`. `convert` turns each value into CSS (`String` by default).
 *
 * @example
 * responsiveProperties("grid-columns", { base: 1, 960: 3 }, "none", (count) => `repeat(${count}, minmax(0, 1fr))`);
 * // { style: { "--grid-columns-base": "repeat(1, minmax(0, 1fr))", "--grid-columns-960": "repeat(3, minmax(0, 1fr))" },
 * //   attributes: { "data-grid-columns-960": "" } }
 */
export function responsiveProperties<Value extends string | number>(
  name: string,
  value: Responsive<Value> | undefined,
  fallback: string,
  convert: (value: Value) => string = String,
): ResponsiveProperties {
  const { base, ...breakpoints } =
    value === undefined || typeof value !== "object"
      ? { base: value as Value | undefined }
      : (value as { base?: Value });
  const style: Record<string, string> = { [`--${name}-base`]: base === undefined ? fallback : convert(base) };
  const attributes: Record<string, string> = {};
  for (const width of Object.keys(breakpoints).sort((first, second) => Number(first) - Number(second))) {
    style[`--${name}-${width}`] = convert((breakpoints as Record<string, Value>)[width]!);
    attributes[`data-${name}-${width}`] = "";
  }
  return { style, attributes };
}

/** One free value for `responsiveStyle`: its name, its value, the fallback without one, and how it becomes CSS. */
export type ResponsiveValue = [
  name: string,
  value: Responsive<string | number> | undefined,
  fallback: string,
  // Each converter takes its own value's type.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  convert?: (value: any) => string,
];

/**
 * Several free values at once (`responsiveProperties` for each), their custom properties and attributes together, for
 * one element.
 *
 * @example
 * const { style, attributes } = responsiveStyle([["grid-columns", columns, "none", tracks], ["grid-areas", areas, "none"]]);
 * <Box {...attributes} style={style} />
 */
export function responsiveStyle(values: readonly ResponsiveValue[]): ResponsiveProperties {
  const style: Record<string, string> = {};
  const attributes: Record<string, string> = {};
  for (const [name, value, fallback, convert] of values) {
    const each = responsiveProperties(name, value, fallback, convert);
    Object.assign(style, each.style);
    Object.assign(attributes, each.attributes);
  }
  return { style, attributes };
}

/**
 * A length in CSS: a number in pixels, anything else as written.
 *
 * @example
 * cssLength(240); // "240px"
 * cssLength("16rem"); // "16rem"
 */
export const cssLength = (length: number | string) => (typeof length === "number" ? `${length}px` : length);
