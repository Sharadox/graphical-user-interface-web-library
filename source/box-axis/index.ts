import type { Axis, AxisDeclarations } from "@sharadox/graphical-user-interface-web-library/box-axis/type";
import { DEFAULT_INTERFACE } from "@sharadox/graphical-user-interface-web-library/interface-configuration";
import type {
  HorizontalPosition,
  Positions,
} from "@sharadox/graphical-user-interface-web-library/interface-configuration/type";

const GLASS = "blur(var(--glass-blur))";

/** One state's tint: its color, its image (a gradient color's gradient) and its glass. */
type Tint = readonly [color: string, image: string, backdrop: string];

/** No tint: nothing behind the box, so nothing to glass. */
const NO_TINT: Tint = ["transparent", "none", "none"];

/**
 * A tint in one of the box's background color's tint colors (`transparent-hover`…: `--backing-*`, its own
 * color unless a `backgroundColor` is given), or its gradient (whose flat color then hides), glassed.
 *
 * @example
 * tintOf("transparent"); // [color-mix(… var(--backing-transparent-color)), var(--backing-transparent-color-gradient, none), blur(…)]
 */
export const tintOf = (name: string): Tint => [
  `color-mix(in srgb, transparent var(--backing-color-gradient-weight), var(--backing-${name}-color))`,
  `var(--backing-${name}-color-gradient, none)`,
  GLASS,
];

/**
 * The tint at rest of a box with the index background (`--backing-rest-*`): none, unless a `backgroundColor` is given,
 * which tints it with that color's transparent color.
 */
const BACKING_REST: Tint = ["var(--backing-rest-color)", "var(--backing-rest-image)", "var(--backing-rest-backdrop)"];

/** The values of a set of tints (`box-tint`, `box-inline-tint`) at rest, hovered and pressed. */
const tints = (prefix: string, rest: Tint, hover: Tint, active: Tint): AxisDeclarations =>
  Object.fromEntries(
    Object.entries({ rest, hover, active }).flatMap(([state, [color, image, backdrop]]) => [
      [`${prefix}-${state}-color`, color],
      [`${prefix}-${state}-image`, image],
      [`${prefix}-${state}-backdrop`, backdrop],
    ]),
  );

/** A filled box's fill: its background color's fill, or its gradient. */
const FILL: AxisDeclarations = {
  "box-fill-color": "var(--backing-background-color)",
  "box-fill-image": "var(--backing-color-gradient, none)",
};

/**
 * A box's background, composing with its variant, each value for every width or per breakpoint (the variants read
 * what it sets, so each stays one source):
 * - `index` (the default): the variant's own, its fill, or its see-through tints while hovered and pressed (none at
 *   rest unless a `backgroundColor` is given, then that color's see-through tint; none at all inline);
 * - `none`: no background in any state, no fill either; the variant's text and border stay.
 */
export const BACKGROUND_AXIS: Axis = {
  attribute: "data-background",
  values: {
    index: {
      rest: {
        ...FILL,
        ...tints("box-tint", BACKING_REST, tintOf("transparent-hover"), tintOf("transparent-active")),
        ...tints("box-inline-tint", NO_TINT, NO_TINT, NO_TINT),
      },
    },
    none: {
      rest: {
        "box-fill-color": "transparent",
        "box-fill-image": "none",
        ...tints("box-tint", NO_TINT, NO_TINT, NO_TINT),
        ...tints("box-inline-tint", NO_TINT, NO_TINT, NO_TINT),
      },
    },
  },
};

/**
 * Whether a box draws its outline, each value for every width or per breakpoint: `index` (the default) draws its
 * variant's edge (an outlined box's border, the others' padding as thick) and the lines between its sections; `none`
 * draws neither, and the box is as tall as its size less both edges (a 16 tag inside a 16 field, which then stays 16
 * pixels tall). Inline boxes have no edge either way.
 */
export const OUTLINE_AXIS: Axis = {
  attribute: "data-outline",
  values: {
    index: { rest: { "box-outline-drawn": "1" } },
    none: { rest: { "box-outline-drawn": "0" } },
  },
};

/** Where every box value starts: a plain, centered flex box with nothing around it. */
export const BOX_INITIAL_VALUES: AxisDeclarations = {
  "box-display": "flex",
  "box-direction": "row",
  // The side the direction leads from, where a prefix sits (1) and a suffix doesn't: left to right, the inline start.
  "box-leading-inline-start": "1",
  "box-leading-inline-end": "0",
  "box-leading-block-start": "0",
  "box-leading-block-end": "0",
  "box-justify": "center",
  "box-align": "center",
  "box-text-align": "center",
  "box-wrap": "nowrap",
  "box-gap": "0px",
  // Whether a gap was given (1), which then wins over the space a box's sections keep between their elements.
  "box-gap-chosen": "0",
  // Whether the box sits in running text (1, the inline variant): its elements and sections sit closer.
  "box-inline": "0",
  "box-padding": "0px",
  "box-minimum-size": "0px",
  "box-section-padding": "0px",
  "box-border-thickness": "0px",
  "box-edge-thickness": "0px",
  // Whether its outline is drawn (1, the default) or not (0): with none, its edge (border or padding) and the line
  // between its sections go, and its size loses both edges.
  "box-outline-drawn": "1",
  "box-line-limit": "10000px",
  "box-border-color": "transparent",
  "box-background": "transparent",
  "box-background-image": "none",
  "box-text-color": "currentcolor",
  "box-text-paint": "none",
  "box-text-fill": "currentcolor",
  "box-text-clip": "border-box",
  // What draws its icons (what is drawn in the current color): its text's color, or its gradient where it paints its
  // text with one.
  "box-icon-paint": "currentcolor",
  "box-border-paint": "none",
  "box-border-gradient-weight": "0%",
  // The line between its sections (prefix | content | suffix).
  "box-separator-thickness": "0px",
  "box-separator-color": "transparent",
  "box-separator-paint": "none",
  "box-separator-gradient-weight": "0%",
  "box-ring-display": "none",
  "box-backdrop": "none",
  "box-glow-paint": "none",
  "box-title-color": "currentcolor",
  // Whether the box is filled (1), so what it draws in colors of its own (code's tokens) takes its fill's text instead.
  "box-on-fill": "0",
  // What the background axis gives the variants (none until a box has a variant): a filled box's fill, and the tints
  // of the others (outlined and transparent, and inline apart) at rest, hovered and pressed.
  "box-fill-color": "transparent",
  "box-fill-image": "none",
  ...tints("box-tint", NO_TINT, NO_TINT, NO_TINT),
  ...tints("box-inline-tint", NO_TINT, NO_TINT, NO_TINT),
};

/**
 * What every variant but inline sets, so one variant replaces another whole, at any breakpoint. The edge is the
 * line's thickness on every one: outlined draws it as a border, the others (without one) as padding, so all are
 * the same size. Without its outline (`--box-outline-drawn` 0) a box has no edge, and its size loses both.
 */
const SIZED: AxisDeclarations = {
  "box-display": "flex",
  "box-inline": "0",
  "box-on-fill": "0",
  "box-section-padding": "var(--current-section-padding)",
  "box-edge-thickness": "calc(var(--box-outline-drawn) * var(--line-thickness))",
  "box-minimum-size": "calc(var(--current-minimum-size) - 2 * (var(--line-thickness) - var(--box-edge-thickness)))",
  // A line of text fits inside the minimum size (less the edges), so the box is exactly 16, 24, 32 or 48 pixels tall
  // (or, without its outline, as tall less both edges).
  "box-line-limit": "calc(var(--current-minimum-size) - 2 * var(--line-thickness))",
};
/** Seen against the page: the color's glow, titles in the color's active color. */
const SEE_THROUGH: AxisDeclarations = {
  "box-glow-paint": "var(--current-color-paint)",
  "box-title-color": "var(--current-active-color)",
};
/** Text in the color, painted with its gradient where it has one. */
const PAINTED_TEXT: AxisDeclarations = {
  "box-text-color": "var(--current-color)",
  "box-text-paint": "var(--current-color-gradient, none)",
  "box-text-fill": "var(--current-text-fill)",
  "box-text-clip": "var(--current-text-clip)",
  "box-icon-paint": "var(--current-icon-paint)",
};
/** No border, no gradient border. */
const UNBORDERED: AxisDeclarations = {
  "box-border-color": "transparent",
  "box-border-paint": "none",
  "box-border-gradient-weight": "0%",
  "box-ring-display": "none",
};
/** No line between sections: only their space parts them. */
const UNSEPARATED: AxisDeclarations = {
  "box-separator-thickness": "0px",
  "box-separator-color": "transparent",
  "box-separator-paint": "none",
  "box-separator-gradient-weight": "0%",
};
/**
 * The background a set of tints (`box-tint`, `box-inline-tint`) gives one state, as the background axis set it: its
 * color, its gradient and its glass.
 */
const background = (prefix: string, state: "rest" | "hover" | "active"): AxisDeclarations => ({
  "box-background": `var(--${prefix}-${state}-color)`,
  "box-background-image": `var(--${prefix}-${state}-image)`,
  "box-backdrop": `var(--${prefix}-${state}-backdrop)`,
});
/**
 * Outlined and transparent: the color's text, and its hover and active text while hovered and pressed, on the tints
 * the background axis gives them (by default none at rest, so nothing to glass: nothing behind them shows through a
 * blur until they have a background; the see-through tints while hovered and pressed). Outlined's border is the
 * color's border color, a gradient on whole lines; transparent has none.
 */
const tinted = (bordered: boolean) => ({
  rest: {
    ...SIZED,
    ...SEE_THROUGH,
    "box-border-thickness": bordered ? "var(--box-edge-thickness)" : "0px",
    ...PAINTED_TEXT,
    ...(bordered
      ? {
          "box-border-color": "var(--current-border-color)",
          "box-border-paint": "var(--current-transparent-color-gradient, none)",
          "box-border-gradient-weight": "var(--current-color-gradient-weight)",
          "box-ring-display": "var(--current-color-gradient-display)",
          // Its sections are parted like its edge: by its border.
          "box-separator-thickness": "var(--box-edge-thickness)",
          "box-separator-color": "var(--current-border-color)",
          "box-separator-paint": "var(--current-transparent-color-gradient, none)",
          "box-separator-gradient-weight": "var(--current-color-gradient-weight)",
        }
      : { ...UNBORDERED, ...UNSEPARATED }),
    ...background("box-tint", "rest"),
  },
  hover: { ...background("box-tint", "hover"), "box-text-color": "var(--current-hover-color)" },
  active: { ...background("box-tint", "active"), "box-text-color": "var(--current-active-color)" },
});

/**
 * The variants: filled, outlined, transparent and inline (a box that sits in running text, like a link). Their
 * backgrounds are the background axis's (`BACKGROUND_AXIS`): transparent with no background is
 * `variant="transparent" background="none"`.
 */
export const VARIANT_AXIS: Axis = {
  attribute: "data-variant",
  values: {
    filled: {
      rest: {
        ...SIZED,
        "box-on-fill": "1",
        "box-border-thickness": "0px",
        // Its inner glow is drawn on its fill.
        "box-glow-paint": "linear-gradient(var(--current-on-color), var(--current-on-color))",
        "box-title-color": "var(--current-on-color)",
        "box-background": "var(--box-fill-color)",
        "box-background-image": "var(--box-fill-image)",
        "box-text-color": "var(--current-on-color)",
        "box-text-paint": "none",
        "box-text-fill": "currentcolor",
        "box-text-clip": "border-box",
        "box-icon-paint": "currentcolor",
        ...UNBORDERED,
        // A line in its text's color parts its sections, in place of the edge's padding there (no size added).
        "box-separator-thickness": "var(--box-edge-thickness)",
        "box-separator-color": "var(--current-on-color)",
        "box-separator-paint": "none",
        "box-separator-gradient-weight": "0%",
        "box-backdrop": "none",
      },
      // Filled never changes when hovered or pressed: only the hand cursor shows it can be clicked.
    },
    outlined: tinted(true),
    transparent: tinted(false),
    inline: {
      rest: {
        "box-display": "inline-flex",
        "box-inline": "1",
        "box-on-fill": "0",
        "box-section-padding": "0px",
        "box-minimum-size": "0px",
        "box-border-thickness": "0px",
        "box-edge-thickness": "0px",
        "box-line-limit": "10000px",
        ...SEE_THROUGH,
        ...PAINTED_TEXT,
        ...UNBORDERED,
        ...UNSEPARATED,
        ...background("box-inline-tint", "rest"),
      },
      hover: { ...background("box-inline-tint", "hover"), "box-text-color": "var(--current-hover-color)" },
      active: { ...background("box-inline-tint", "active"), "box-text-color": "var(--current-active-color)" },
    },
  },
};

const simple = (attribute: string, property: string, values: Record<string, string>): Axis => ({
  attribute,
  values: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { rest: { [property]: value } }])),
});
const same = (...names: string[]) => Object.fromEntries(names.map((name) => [name, name]));

/** The logical sides of a box. */
const SIDES = ["inline-start", "inline-end", "block-start", "block-end"] as const;

/** Each direction's flex direction and the logical side it leads from. */
const DIRECTIONS: Record<string, [string, (typeof SIDES)[number]]> = {
  "left-to-right": ["row", "inline-start"],
  "right-to-left": ["row-reverse", "inline-end"],
  "top-to-bottom": ["column", "block-start"],
  "bottom-to-top": ["column-reverse", "block-end"],
};

/**
 * The direction sections and children follow; left to right follows the reading direction (it flips in Arabic). With
 * it goes the side it leads from (`--box-leading-<side>`: 1 on that side, 0 on the others), so the line between a
 * section and the content lands between them whatever the direction, at every breakpoint.
 */
export const DIRECTION_AXIS: Axis = {
  attribute: "data-direction",
  values: Object.fromEntries(
    Object.entries(DIRECTIONS).map(([name, [direction, leading]]) => [
      name,
      {
        rest: {
          "box-direction": direction,
          ...Object.fromEntries(SIDES.map((side) => [`box-leading-${side}`, side === leading ? "1" : "0"])),
        },
      },
    ]),
  ),
};
/** Along the direction: start, center (the default), end; left and right only where a side must be fixed. */
export const JUSTIFY_AXIS = simple(
  "data-justify",
  "box-justify",
  same("start", "center", "end", "left", "right", "space-between"),
);
/** Across the direction. */
export const ALIGN_AXIS = simple("data-align", "box-align", same("start", "center", "end", "stretch", "baseline"));
/** The text inside, centered by default. */
export const TEXT_ALIGN_AXIS = simple(
  "data-text-align",
  "box-text-align",
  same("start", "center", "end", "left", "right"),
);

/** Whether children wrap onto more lines when they don't fit. */
export const WRAP_AXIS = simple("data-wrap", "box-wrap", same("wrap", "nowrap"));

/** Spaces from the scale: `data-gap="8"` is `var(--scale-8)`. */
const spaced = (attribute: string, property: string, scale: readonly number[]) =>
  simple(attribute, property, Object.fromEntries(scale.map((step) => [String(step), `var(--scale-${step})`])));

/**
 * A horizontal position's place for a glow (`--glow-x`, from 0 to 1 of the box); a logical one follows the reading
 * direction through the glow's `--glow-inline-origin` and `--glow-inline-direction`.
 */
export function glowHorizontal(position: HorizontalPosition): AxisDeclarations {
  return placeAcross("glow", position);
}

/**
 * A horizontal position's place for a piece placed over a box (`--<name>-x`, from 0 to 1 of the box); a logical one
 * follows the reading direction through the piece's `--<name>-inline-origin` and `--<name>-inline-direction`.
 *
 * @example
 * placeAcross("indicator", { inline: 1 }); // { "indicator-x": "calc(var(--indicator-inline-origin) + var(--indicator-inline-direction) * 1)" }
 */
export function placeAcross(name: string, position: HorizontalPosition): AxisDeclarations {
  return {
    [`${name}-x`]:
      "x" in position
        ? String(position.x)
        : `calc(var(--${name}-inline-origin) + var(--${name}-inline-direction) * ${position.inline})`,
  };
}

/** A vertical position's place for a glow (`--glow-y`, from 0 to 1 of the box). */
export const glowVertical = (position: number): AxisDeclarations => ({ "glow-y": String(position) });

/** Where a glow rests until the pointer comes near, along each axis apart: every position of the interface. */
export const glowAxes = (positions: Positions): Axis[] => [
  {
    attribute: "data-glow-horizontal",
    values: Object.fromEntries(
      Object.entries(positions.horizontal).map(([name, position]) => [name, { rest: glowHorizontal(position) }]),
    ),
  },
  {
    attribute: "data-glow-vertical",
    values: Object.fromEntries(
      Object.entries(positions.vertical).map(([name, position]) => [name, { rest: glowVertical(position) }]),
    ),
  },
];

/**
 * Where an indicator sits over its host, along each axis apart: every position of the interface
 * (`--indicator-x`, `--indicator-y`, from 0 to 1 of the host).
 *
 * @example
 * indicatorAxes(DEFAULT_INTERFACE.positions).map((axis) => axis.attribute); // ["data-indicator-horizontal", "data-indicator-vertical"]
 */
export const indicatorAxes = (positions: Positions): Axis[] => [
  {
    attribute: "data-indicator-horizontal",
    values: Object.fromEntries(
      Object.entries(positions.horizontal).map(([name, position]) => [
        name,
        { rest: placeAcross("indicator", position) },
      ]),
    ),
  },
  {
    attribute: "data-indicator-vertical",
    values: Object.fromEntries(
      Object.entries(positions.vertical).map(([name, position]) => [
        name,
        { rest: { "indicator-y": String(position) } },
      ]),
    ),
  },
];

/**
 * Every axis of a box, in the order their rules are written: variant, background, outline, direction, justify, align, text align, and the
 * gap and padding from the scale, where a glow rests along each axis and where an indicator sits (every position of the
 * interface).
 *
 * @example
 * boxAxes(DEFAULT_INTERFACE.scale).map((axis) => axis.attribute); // ["data-variant", "data-background", "data-outline", "data-direction", …]
 */
export function boxAxes(scale: readonly number[], positions: Positions = DEFAULT_INTERFACE.positions): Axis[] {
  return [
    VARIANT_AXIS,
    BACKGROUND_AXIS,
    OUTLINE_AXIS,
    DIRECTION_AXIS,
    JUSTIFY_AXIS,
    ALIGN_AXIS,
    TEXT_ALIGN_AXIS,
    WRAP_AXIS,
    // A gap given is chosen: it is also the space between the elements inside the box's sections.
    {
      attribute: "data-gap",
      values: Object.fromEntries(
        scale.map((step) => [String(step), { rest: { "box-gap": `var(--scale-${step})`, "box-gap-chosen": "1" } }]),
      ),
    },
    spaced("data-padding", "box-padding", scale),
    ...glowAxes(positions),
    ...indicatorAxes(positions),
  ];
}
