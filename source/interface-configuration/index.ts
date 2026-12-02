import type {
  ColorDefinition,
  ColorReference,
  InterfaceConfiguration,
  InterfaceOverrides,
  Positions,
  ScrollbarState,
  ScrollbarVariant,
} from "@sharadox/graphical-user-interface-web-library/interface-configuration/type";

/** The color style that follows the device's light or dark preference. */
export const INHERIT_COLOR_STYLE = "inherit";

/**
 * The color that follows the parent: its current color, or the text on its fill when the parent is filled, so it
 * always shows. Never one of the interface's own colors.
 */
export const INHERIT_COLOR = "inherit";

const both = (rgb: string) => ({ white: rgb, black: rgb });

/**
 * Every place along each axis of a box, apart, so any horizontal one goes with any vertical one: logical first (start
 * and end follow the reading direction: they flip in Arabic), then physical, from 0 to 1 of each side.
 */
const POSITIONS: Positions = {
  horizontal: { start: { inline: 0 }, center: { x: 0.5 }, end: { inline: 1 }, left: { x: 0 }, right: { x: 1 } },
  vertical: { start: 0, center: 0.5, end: 1, top: 0, bottom: 1 },
};
const interactiveSize = (minimum: string, font: string) => ({
  "minimum-size": minimum,
  "font-size": font,
  "font-weight": "var(--interactive-font-weight)",
  "field-font-weight": "var(--field-font-weight)",
  "section-padding": "var(--scale-8)",
});

/**
 * The generic interface: white and black color styles (and `inherit`), the constant colors with their RGB channels,
 * the colors that refer to them (index, every component's color; focus, the keyboard's focus ring, magenta; the
 * rainbow, painted with the six hues), three corner
 * styles, three line styles, the scale, the breakpoints, four interactive sizes (16, 24, 32 and 48 pixels tall, named
 * by their height), every position, the scrollbars' look
 * (brand, outlined, enabled) and every shared value, each pointing to its source.
 */
export const DEFAULT_INTERFACE: InterfaceConfiguration = {
  colorStyles: { white: { scheme: "light" }, black: { scheme: "dark" } },
  inheritColorStyles: { light: "white", dark: "black" },
  defaultColorStyle: INHERIT_COLOR_STYLE,
  colors: {
    black: { rgb: both("0 0 0"), on: "white" },
    white: { rgb: both("255 255 255"), on: "black" },
    red: { rgb: { white: "220 38 38", black: "255 69 58" } },
    green: { rgb: { white: "22 163 74", black: "48 209 88" } },
    blue: { rgb: { white: "37 99 235", black: "10 132 255" } },
    cyan: { rgb: { white: "8 145 178", black: "0 255 255" } },
    magenta: { rgb: { white: "192 38 211", black: "255 0 255" } },
    yellow: { rgb: { white: "202 138 4", black: "255 214 10" } },
    foreground: { of: { white: "black", black: "white" }, on: "background" },
    middleground: { rgb: { white: "94 94 94", black: "161 161 161" } },
    background: { of: { white: "white", black: "black" } },
    brand: { of: "foreground", on: "background" },
    information: { of: "blue" },
    success: { of: "green" },
    warn: { of: "yellow" },
    error: { of: "red" },
    // The keyboard's focus ring, outside every box.
    focus: { of: "magenta" },
    index: {
      of: "middleground",
      on: "background",
      hover: "foreground",
      background: "foreground",
      border: "foreground",
      // Its highlight (a mark's tint) mirrors the brand.
      highlight: "brand",
    },
    rainbow: { of: "foreground", on: "foreground", gradient: ["red", "yellow", "green", "cyan", "blue", "magenta"] },
  },
  cornerStyles: { square: "0px", rounded: "4px", circle: "24px" },
  defaultCornerStyle: "rounded",
  lineStyles: { line: "solid", dotted: "dotted", dashed: "dashed" },
  defaultLineStyle: "line",
  scale: [0, 4, 8, 10, 12, 14, 16, 24, 32, 64, 128],
  breakpoints: [640, 960, 1280],
  // Each size is named by its height in pixels; its font (and its icons) grow with it.
  sizes: {
    16: interactiveSize("var(--scale-16)", "var(--scale-10)"),
    24: interactiveSize("var(--scale-24)", "var(--scale-12)"),
    32: interactiveSize("var(--scale-32)", "var(--scale-14)"),
    48: interactiveSize("48px", "var(--scale-16)"),
  },
  defaultSize: 32,
  positions: POSITIONS,
  defaultGlowPosition: { horizontal: "center", vertical: "end" },
  defaultScrollbar: { color: "brand", variant: "transparent", state: "active" },
  values: {
    "color-rgb-alpha": "100%",
    "transparent-color-rgb-alpha": "15%",
    "transparent-hover-color-rgb-alpha": "var(--transparent-color-rgb-alpha)",
    "transparent-active-color-rgb-alpha": "var(--transparent-hover-color-rgb-alpha)",
    "disabled-opacity": "50%",
    "line-thickness": "1px",
    // Twice a line's thickness, outside the box with a 4px gap, so it never covers the box.
    "focus-thickness": "calc(2 * var(--line-thickness))",
    "focus-offset": "4px",
    "quick-duration": "0.1s",
    duration: "0.25s",
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    // The coming curve turned around: a piece leaves exactly as it came in, backwards.
    "leaving-easing": "cubic-bezier(0.64, 0, 0.78, 0)",
    "glass-blur": "var(--scale-16)",
    // Between the elements inside a section (an icon and its words), unless the box is given a gap; in running text
    // (an inline box), closer, and also between its sections and its text.
    "element-gap": "var(--scale-8)",
    "inline-element-gap": "var(--scale-4)",
    "interactive-font-weight": "500",
    "field-font-weight": "400",
    "line-height": "1.25",
    "font-family": "system-ui, sans-serif",
    // Code's font, and its tokens' colors from the palette (each color style has its own); on a fill, tokens take
    // the fill's text color instead (see `…/code`).
    "monospace-font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "code-comment-color": "var(--middleground-color)",
    "code-keyword-color": "var(--magenta-color)",
    "code-string-color": "var(--green-color)",
    "code-number-color": "var(--yellow-color)",
    "code-title-color": "var(--blue-color)",
    "code-type-color": "var(--cyan-color)",
    "code-attribute-color": "var(--cyan-color)",
    "code-tag-color": "var(--red-color)",
    "code-addition-color": "var(--green-color)",
    "code-deletion-color": "var(--red-color)",
    "wrapper-width": "1280px",
    "wrapper-padding": "var(--scale-16)",
    "wrapper-block-padding": "var(--scale-32)",
    "spinner-duration": "0.8s",
    "gradient-angle": "90deg",
    "glow-range": "var(--scale-128)",
    "glow-overflow": "var(--scale-8)",
    // Its width, from the box's (its layer is a size container): 60% of the width plus 60% of the height.
    "glow-size": "max(var(--scale-64), calc(60cqw + 60cqh))",
    "glow-opacity": "50%",
    "glow-breathe-duration": "4s",
    "glow-float-duration": "7s",
    "glow-press-scale": "1.35",
  },
};

/** Whether a color is a reference to another color rather than constant RGB channels. */
export function isReference(color: ColorDefinition): color is ColorReference {
  return "of" in color;
}

/** The variants a scrollbar's thumb can wear. */
const SCROLLBAR_VARIANTS: readonly ScrollbarVariant[] = ["filled", "outlined", "transparent"];
/** The states a scrollbar can be in. */
const SCROLLBAR_STATES: readonly ScrollbarState[] = ["index", "enabled", "hover", "active", "loading", "disabled"];

const KEBAB_CASE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** Every color a color refers to in each color style, for checks. */
function referencesOf(color: ColorDefinition, styles: string[]): string[] {
  const own = [color.on, color.hover, color.active, color.background, color.border, ...(color.gradient ?? [])].filter(
    (name): name is string => name !== undefined,
  );
  if (!isReference(color)) return own;
  return [...own, ...(typeof color.of === "string" ? [color.of] : styles.map((style) => color.of[style as never]!))];
}

/** Checks that every name a configuration uses exists, and that no color refers back to itself. */
function check(configuration: InterfaceConfiguration): InterfaceConfiguration {
  const styles = Object.keys(configuration.colorStyles);
  if (styles.includes(INHERIT_COLOR_STYLE)) throw new Error(`"${INHERIT_COLOR_STYLE}" is not a color style`);
  for (const style of [configuration.defaultColorStyle, ...Object.values(configuration.inheritColorStyles)]) {
    if (style !== INHERIT_COLOR_STYLE && !styles.includes(style)) throw new Error(`no color style "${style}"`);
  }
  const { colors } = configuration;
  if (colors[INHERIT_COLOR]) throw new Error(`"${INHERIT_COLOR}" is not a color`);
  for (const [name, color] of Object.entries(colors)) {
    if (!KEBAB_CASE.test(name)) throw new Error(`"${name}" is not a kebab-case name`);
    for (const style of styles) {
      if (isReference(color) && typeof color.of !== "string" && !color.of[style])
        throw new Error(`color "${name}" has no color for the "${style}" style`);
      if (!isReference(color) && !color.rgb[style])
        throw new Error(`color "${name}" has no rgb for the "${style}" style`);
    }
    for (const reference of referencesOf(color, styles)) {
      if (!colors[reference]) throw new Error(`color "${name}" refers to "${reference}"`);
    }
  }
  // A reference that, followed, comes back to where it started would never resolve in CSS.
  for (const start of Object.keys(colors)) {
    for (const style of styles) {
      const seen = new Set<string>();
      let current: ColorDefinition = colors[start]!;
      let name = start;
      while (isReference(current)) {
        if (seen.has(name)) throw new Error(`color "${start}" refers to itself`);
        seen.add(name);
        name = typeof current.of === "string" ? current.of : current.of[style]!;
        current = colors[name]!;
      }
    }
  }
  const named = [
    ["corner style", configuration.cornerStyles, configuration.defaultCornerStyle],
    ["line style", configuration.lineStyles, configuration.defaultLineStyle],
    ["size", configuration.sizes, configuration.defaultSize],
  ] as const;
  for (const [kind, options, chosen] of named) if (!(chosen in options)) throw new Error(`no ${kind} "${chosen}"`);
  for (const axis of ["horizontal", "vertical"] as const) {
    const chosen = configuration.defaultGlowPosition[axis];
    if (!(chosen in configuration.positions[axis])) throw new Error(`no ${axis} position "${chosen}"`);
  }
  const { color, variant, state } = configuration.defaultScrollbar;
  if (!configuration.colors[color]) throw new Error(`no scrollbar color "${color}"`);
  if (!SCROLLBAR_VARIANTS.includes(variant)) throw new Error(`no scrollbar variant "${variant}"`);
  if (!SCROLLBAR_STATES.includes(state)) throw new Error(`no scrollbar state "${state}"`);
  return configuration;
}

/**
 * A brand's interface: the defaults with its changes (each color, style, size and value merged one level deep),
 * checked so every name it uses exists. A new color needs only its RGB channels; every value of it is derived.
 *
 * @example
 * export const INTERFACE = defineInterface({
 *   colors: { gold: { rgb: { white: "180 140 60", black: "212 175 90" } }, brand: { of: "gold" } },
 *   defaultCornerStyle: "circle",
 *   defaultScrollbar: { variant: "filled" },
 * });
 */
export function defineInterface(overrides: InterfaceOverrides = {}): InterfaceConfiguration {
  const base = DEFAULT_INTERFACE;
  const sizes = { ...base.sizes };
  for (const [name, size] of Object.entries(overrides.sizes ?? {}))
    sizes[Number(name)] = { ...sizes[Number(name)], ...size };
  return check({
    ...base,
    ...overrides,
    colorStyles: { ...base.colorStyles, ...overrides.colorStyles },
    inheritColorStyles: { ...base.inheritColorStyles, ...overrides.inheritColorStyles },
    colors: { ...base.colors, ...overrides.colors },
    cornerStyles: { ...base.cornerStyles, ...overrides.cornerStyles },
    lineStyles: { ...base.lineStyles, ...overrides.lineStyles },
    sizes,
    positions: {
      horizontal: { ...base.positions.horizontal, ...overrides.positions?.horizontal },
      vertical: { ...base.positions.vertical, ...overrides.positions?.vertical },
    },
    defaultGlowPosition: { ...base.defaultGlowPosition, ...overrides.defaultGlowPosition },
    defaultScrollbar: { ...base.defaultScrollbar, ...overrides.defaultScrollbar },
    values: { ...base.values, ...overrides.values },
  });
}
