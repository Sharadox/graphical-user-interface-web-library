import {
  INHERIT_COLOR,
  INHERIT_COLOR_STYLE,
  isReference,
} from "@sharadox/graphical-user-interface-web-library/interface-configuration";
import {
  BACKGROUND_AXIS,
  BOX_INITIAL_VALUES,
  VARIANT_AXIS,
  boxAxes,
  glowHorizontal,
  glowVertical,
  tintOf,
} from "@sharadox/graphical-user-interface-web-library/box-axis";
import { RESPONSIVE_PROPERTIES } from "@sharadox/graphical-user-interface-web-library/responsive-property";
import { interfaceGradientId } from "@sharadox/graphical-user-interface-web-library/interface-gradient";
import type { Axis, AxisDeclarations } from "@sharadox/graphical-user-interface-web-library/box-axis/type";
import type {
  ColorDefinition,
  InterfaceConfiguration,
} from "@sharadox/graphical-user-interface-web-library/interface-configuration/type";

/**
 * The parts of a color: its text on a fill, its text hovered and pressed, its fill (and tint), its border, its
 * highlight (a mark's tint). A reference takes each from the color it points to, unless it sets it (or the part it
 * follows: pressed follows hovered, the border and the highlight the fill).
 */
const PARTS = ["on", "hover", "active", "background", "border", "highlight"] as const;
type Part = (typeof PARTS)[number];
/** What a gradient gives a color, each taken whole by a reference without its own gradient. */
const GRADIENT_VALUES = [
  "color-gradient",
  "transparent-color-gradient",
  "transparent-hover-color-gradient",
  "transparent-active-color-gradient",
  "opaque-transparent-color-gradient",
  "opaque-transparent-hover-color-gradient",
  "opaque-transparent-active-color-gradient",
  "color-gradient-weight",
  "color-gradient-display",
  "text-fill",
  "text-clip",
  "icon-paint",
] as const;
/** The part a part follows when a color doesn't set it. */
const FOLLOWS: Partial<Record<Part, Part>> = { active: "hover", border: "background", highlight: "background" };

type Declarations = string[];
const block = (selector: string, declarations: Declarations) => `${selector}{${declarations.join(";")}}`;
const media = (query: string, rules: string[]) => `@media ${query}{${rules.join("")}}`;
const attribute = (name: string, breakpoint?: number) => (breakpoint ? `${name}-${breakpoint}` : name);
const select = (name: string, value: string, breakpoint?: number) => `[${attribute(name, breakpoint)}="${value}"]`;
const take = (name: string, target: string, values: readonly string[]) =>
  values.map((value) => `--${name}-${value}:var(--${target}-${value})`);

/** The source of a color's part when the color decides it: the color it names, the part it follows, or a default. */
function ownPart(name: string, color: ColorDefinition, part: Part): string | undefined {
  const chosen = color[part];
  if (chosen) return `--${name}-${part}-color-rgb:var(--${chosen}-color-rgb)`;
  const follows = FOLLOWS[part];
  if (follows && (!isReference(color) || color[follows]))
    return `--${name}-${part}-color-rgb:var(--${name}-${follows}-color-rgb)`;
  if (isReference(color)) return undefined;
  return `--${name}-${part}-color-rgb:var(--${part === "on" ? "foreground" : name}-color-rgb)`;
}

/** A gradient through the colors at one of the color's alphas (`mirrored`: 100% less it, for opaque transparency). */
const gradient = (name: string, colors: readonly string[], alpha: string, mirrored = false) =>
  `linear-gradient(var(--${name}-gradient-angle), ${colors
    .map(
      (stop) =>
        `rgb(var(--${stop}-color-rgb) / ${mirrored ? `calc(100% - var(--${name}-${alpha}))` : `var(--${name}-${alpha})`})`,
    )
    .join(", ")})`;

/**
 * A color's own gradient, at its alpha and each transparent alpha, and the flags the box reads (how much of the flat
 * color to hide, whether to draw the gradient border, the text's fill); a flat constant color says it has none.
 */
function ownGradient(name: string, color: ColorDefinition): Declarations {
  if (color.gradient) {
    const colors = color.gradient;
    return [
      `--${name}-gradient-angle:var(--gradient-angle)`,
      `--${name}-color-gradient:${gradient(name, colors, "color-rgb-alpha")}`,
      `--${name}-transparent-color-gradient:${gradient(name, colors, "transparent-color-rgb-alpha")}`,
      `--${name}-transparent-hover-color-gradient:${gradient(name, colors, "transparent-hover-color-rgb-alpha")}`,
      `--${name}-transparent-active-color-gradient:${gradient(name, colors, "transparent-active-color-rgb-alpha")}`,
      // The same see-through gradients with their alphas mirrored, which a box's background takes with opaque
      // transparency.
      ...["", "hover-", "active-"].map(
        (state) =>
          `--${name}-opaque-transparent-${state}color-gradient:${gradient(name, colors, `transparent-${state}color-rgb-alpha`, true)}`,
      ),
      `--${name}-color-gradient-weight:100%`,
      `--${name}-color-gradient-display:block`,
      `--${name}-text-fill:transparent`,
      `--${name}-text-clip:text`,
      // Its icons in its gradient: the paint server the interface draws for it (`InterfaceStyle`), else flat.
      `--${name}-icon-paint:url(#${interfaceGradientId(name)}) currentcolor`,
    ];
  }
  if (isReference(color)) return [];
  return [
    `--${name}-color-gradient-weight:0%`,
    `--${name}-color-gradient-display:none`,
    `--${name}-text-fill:currentcolor`,
    `--${name}-text-clip:border-box`,
    `--${name}-icon-paint:currentcolor`,
  ];
}

/** What a reference takes from the color it points to: its channels, its gradient and every part it doesn't set. */
function referenceDeclarations(name: string, color: ColorDefinition, target: string): Declarations {
  return [
    `--${name}-color-rgb:var(--${target}-color-rgb)`,
    ...(color.gradient ? [] : take(name, target, GRADIENT_VALUES)),
    ...PARTS.filter((part) => ownPart(name, color, part) === undefined).map(
      (part) => `--${name}-${part}-color-rgb:var(--${target}-${part}-color-rgb)`,
    ),
  ];
}

/** A color style's sources: each constant color's channels, and the colors chosen per style. */
function colorStyleDeclarations(configuration: InterfaceConfiguration, style: string): Declarations {
  const declarations = [`color-scheme:${configuration.colorStyles[style]!.scheme}`];
  for (const [name, color] of Object.entries(configuration.colors)) {
    if (!isReference(color)) declarations.push(`--${name}-color-rgb:${color.rgb[style]}`);
    else if (typeof color.of !== "string") declarations.push(...referenceDeclarations(name, color, color.of[style]!));
  }
  return declarations;
}

/**
 * The formulas every color (and the color a component wears) derives from its channels, alphas and gradient; its
 * alphas are the interface's (`alphas` names whose they are instead: `current-` for a box's background color).
 */
function formulas(name: string, alphas = ""): Declarations {
  const color_ = `--${name}`;
  const opaque = (part: string) =>
    `${color_}-${part}-color:rgb(var(${color_}-${part}-color-rgb) / var(${color_}-color-rgb-alpha))`;
  return [
    `${color_}-color-rgb-alpha:var(--${alphas}color-rgb-alpha)`,
    `${color_}-color:rgb(var(${color_}-color-rgb) / var(${color_}-color-rgb-alpha))`,
    `${color_}-transparent-color-rgb-alpha:var(--${alphas}transparent-color-rgb-alpha)`,
    `${color_}-transparent-color:rgb(var(${color_}-background-color-rgb) / var(${color_}-transparent-color-rgb-alpha))`,
    ...(["hover", "active"] as const).flatMap((state) => [
      `${color_}-transparent-${state}-color-rgb-alpha:var(--${alphas}transparent-${state}-color-rgb-alpha)`,
      `${color_}-transparent-${state}-color:rgb(var(${color_}-background-color-rgb) / var(${color_}-transparent-${state}-color-rgb-alpha))`,
    ]),
    `${color_}-border-color:rgb(var(${color_}-border-color-rgb) / var(${color_}-transparent-color-rgb-alpha))`,
    `${color_}-highlight-color:rgb(var(${color_}-highlight-color-rgb) / var(${color_}-transparent-color-rgb-alpha))`,
    `${color_}-on-color:rgb(var(${color_}-on-color-rgb))`,
    opaque("hover"),
    opaque("active"),
    opaque("background"),
    `${color_}-color-paint:var(${color_}-color-gradient, linear-gradient(var(${color_}-color), var(${color_}-color)))`,
  ];
}

/** Every value of a color, derived in each scope from its sources, so a style switched anywhere reaches them all. */
function derivedDeclarations(name: string, color: ColorDefinition): Declarations {
  const fixedReference = isReference(color) && typeof color.of === "string" ? color.of : undefined;
  return [
    ...(fixedReference ? referenceDeclarations(name, color, fixedReference) : []),
    ...PARTS.map((part) => ownPart(name, color, part)).filter((declaration) => declaration !== undefined),
    ...ownGradient(name, color),
    ...formulas(name),
  ];
}

/** The same formulas for the color a component wears (`--current-*`), derived on the component itself. */
const CURRENT: Declarations = formulas("current");

/** A color's sources: its channels, parts, gradient and flags. */
const SOURCES = ["color-rgb", ...PARTS.map((part) => `${part}-color-rgb`), ...GRADIENT_VALUES];

/** Points a component's current values at one color: its channels, parts, gradient and flags. */
const currentColor = (name: string): Declarations => take("current", name, SOURCES);

/** What a scope hands down to a child of color `inherit` (`--inherited-*`): its own current color. */
const HANDED_DOWN: Declarations = take("inherited", "current", SOURCES);

/**
 * What a filled box hands down instead: the text on its fill, flat, with the fill as the text on it, so an inheriting
 * child always shows on it.
 */
const HANDED_DOWN_ON_FILL: Declarations = [
  ...SOURCES.map((source) => {
    const values: Record<string, string> = {
      "on-color-rgb": "var(--backing-background-color-rgb)",
      "color-gradient-weight": "0%",
      "color-gradient-display": "none",
      "text-fill": "currentcolor",
      "text-clip": "border-box",
      "icon-paint": "currentcolor",
    };
    const value = values[source] ?? (source.endsWith("-gradient") ? "initial" : "var(--current-on-color-rgb)");
    return `--inherited-${source}:${value}`;
  }),
];

/**
 * A box's background color (`--backing-*`), what its fill and tints are painted from: by default its own color,
 * derived on the box with its color's alphas, so an alpha changed on one piece changes its background too; no tint at
 * rest.
 */
const BACKING_DEFAULTS: Declarations = [
  ...take("backing", "current", SOURCES),
  "--backing-rest-color:transparent",
  "--backing-rest-image:none",
  "--backing-rest-backdrop:none",
  ...formulas("backing", "current-"),
];

/**
 * Opaque transparency (`data-opaque-transparency`, what floats over the page): only the see-through tints of the box's
 * background mirrored, their alpha 100% less itself (15% becomes 85%), at rest, hovered and pressed, flat or a
 * gradient color's gradient; from the box's own alphas, so a brand's (or a piece's) alpha configuration still drives
 * it. The alphas themselves stay, so nothing else derived from them turns: its text, its border, its fill and the rest
 * of its variant's look keep theirs, and a box inside derives its own again.
 */
const OPAQUE_TRANSPARENCY: Declarations = [
  ...["", "hover-", "active-"].map(
    (state) =>
      `--backing-transparent-${state}color:rgb(var(--backing-background-color-rgb) / calc(100% - var(--backing-transparent-${state}color-rgb-alpha)))`,
  ),
  ...["", "hover-", "active-"].map(
    (state) => `--backing-transparent-${state}color-gradient:var(--backing-opaque-transparent-${state}color-gradient)`,
  ),
];

/**
 * A background color given (`data-background-color`): the background takes that color's sources (an inheriting one
 * what its parent handed down, passed on as it is) and, at rest, that color's see-through tint.
 */
const backing = (name: string): Declarations => [
  ...(name === INHERIT_COLOR ? SOURCES.map((source) => `--inherited-${source}:inherit`) : []),
  ...take("backing", name === INHERIT_COLOR ? "inherited" : name, SOURCES),
  ...tintOf("transparent").map((value, index) => `--backing-rest-${["color", "image", "backdrop"][index]}:${value}`),
];

/**
 * A child of color `inherit` wears what its parent handed down and passes it on as it is: never from its own current
 * color, which would loop.
 */
const INHERITING: Declarations = [
  ...take("current", "inherited", SOURCES),
  ...SOURCES.map((source) => `--inherited-${source}:inherit`),
];

/** A small triangle in `color`: a right-angled wedge from its tip at `at`, opening toward `from` + 45deg. */
const scrollbarTriangle = (color: string, from: string, at: string) =>
  `background-image:conic-gradient(from ${from} at ${at}, ${color} 90deg, transparent 0)`;

/** The scrollbar's thickness: the line, then the thumb (8) with 4px on either side. */
const SCROLLBAR_THICKNESS = "calc(var(--scale-16) + var(--line-thickness))";

/** What parts the thumb from the line on its inner edge: the 4px gap and the line's room. */
const SCROLLBAR_THUMB_GAP = "calc(var(--scale-4) + var(--line-thickness))";

/** A thumb's look: its background (its fill when filled, else its state's tint) and its outline when outlined. */
const thumbLook = (variant: string, fill: string, tint: string, outline: string): Declarations => [
  `background-color:${variant === "filled" ? fill : tint}`,
  `box-shadow:${variant === "outlined" ? `inset 0 0 0 var(--line-thickness) ${outline}` : "none"}`,
];

/** Each state's tint on a thumb that isn't filled: none at rest, the color's see-through hover or pressed tint. */
const THUMB_TINTS: Readonly<Record<string, string | undefined>> = {
  hover: "transparent-hover",
  active: "transparent-active",
  loading: "transparent-active",
};

/**
 * The scrollbars' background: a floating piece's, the `background` color's pressed tint with opaque transparency (its
 * alpha mirrored: 15% becomes 85%).
 */
const SCROLLBAR_TRACK =
  "rgb(var(--background-background-color-rgb) / calc(100% - var(--background-transparent-active-color-rgb-alpha)))";

/**
 * A page held still (`useScrollLock`): its gutter's color, the scrollbars' background laid over the page's own color
 * (`--scroll-lock-canvas-color`, measured by the lock), the only thing a browser paints in a gutter.
 */
const SCROLL_LOCK_GUTTER =
  "color-mix(in srgb, rgb(var(--background-background-color-rgb)) calc(100% - var(--background-transparent-active-color-rgb-alpha)), var(--scroll-lock-canvas-color))";

/**
 * The page's scrollbars and every scrolling box's, in one place, in the configuration's look (`defaultScrollbar`:
 * brand, transparent, active by default), in each scope's color style. Its background is a floating piece's: the
 * `background` color's pressed tint with opaque transparency (85%), glassed where the browser can; a straight line on
 * the scrollbar's inner edge in the color's border color (a line parts, it is never curved); the thumb in the variant
 * and state (filled: the color's fill; outlined: its outline; outlined and transparent on their state's tint: none at
 * rest, the see-through hover tint hovered, the pressed one active or loading), with the interface's corners (it is an
 * outline), turning filled when hovered and while grabbed (only the thumb; the track stays); disabled, faded and
 * still. The page always shows its scrollbar (its line too), even with nothing to scroll: the line is the scrollbar's
 * own edge, which is always drawn, not its track's, which isn't when there is nothing to scroll. Held still
 * (`data-scroll-locked`, see `useScrollLock`), the page can't scroll at all (its overflow hidden, its gutter kept), and
 * its gutter keeps the track's look without the thumb: the track's color over the page's, and the line drawn by the
 * lock's stand-in (`data-scroll-lock-line`). Chromium and Safari
 * draw the WebKit scrollbar (which the standard properties would switch off in Chromium): the thumb 4px from the
 * line, the page's edge and the buttons, and a button at each end with a small triangle (in the fill when filled,
 * else in the border color), the line running past it. The others take the standard properties (thin, the thumb's
 * color on the background), which draw no buttons, line or gaps.
 */
function scrollbarRules({ color, variant, state }: InterfaceConfiguration["defaultScrollbar"]): string[] {
  const disabled = state === "disabled";
  const paint = (value: string) =>
    disabled ? `color-mix(in srgb, ${value} var(--disabled-opacity), transparent)` : value;
  const fill = paint(`var(--${color}-background-color)`);
  const border = paint(`var(--${color}-border-color)`);
  const tintName = THUMB_TINTS[state];
  const tint = tintName ? `var(--${color}-${tintName}-color)` : "transparent";
  // The triangles' color: the fill when filled, else the border's.
  const mark = variant === "filled" ? fill : border;
  // The thumb's own color, for the standard properties: its fill, its tint, or its outline's.
  const thumb = variant === "filled" ? fill : tintName ? tint : border;
  const line = `var(--line-thickness) var(--line-style) ${border}`;
  return [
    `@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:${thumb} ${SCROLLBAR_TRACK}}}`,
    // At no weight: a site's own overflow wins.
    block(":where(html)", ["overflow-y:scroll"]),
    // Held still (`useScrollLock`), the page can't scroll at all, whatever clears the root's own overflow (the phone
    // menu's own lock).
    block(":root[data-scroll-locked]", ["overflow:hidden !important"]),
    // Its gutter kept so nothing moves, only where the scrollbar takes room: where scrollbars float over the page a kept
    // gutter would be an empty strip pushing the page and every fixed piece (a drawer) aside.
    // The gutter keeps the track's look without its thumb: the root's background, all a browser paints there, is the
    // track's color over the page's own (measured by the lock), and the lock's stand-in draws the line along it, just
    // inside the screen (a browser paints nothing else in the gutter), where the scrollbar has one.
    block(':root[data-scroll-locked="scrollbar"]', [
      "scrollbar-gutter:stable",
      `background-color:${SCROLL_LOCK_GUTTER}`,
    ]),
    block("[data-scroll-lock-line]", [
      "position:fixed",
      "inset:0",
      "z-index:2147483647",
      "inline-size:auto",
      "block-size:auto",
      "margin:0",
      "padding:0",
      "border:0",
      "background:none",
      "overflow:visible",
      "pointer-events:none",
    ]),
    // The line over the gutter's color, as the scrollbar's is over its track, whatever is open over the page under it.
    `@supports selector(::-webkit-scrollbar){${block("[data-scroll-lock-line=right]", ["left:auto", `border-left:${line}`, `background:${SCROLL_LOCK_GUTTER}`])}${block("[data-scroll-lock-line=left]", ["right:auto", `border-right:${line}`, `background:${SCROLL_LOCK_GUTTER}`])}}`,
    block("::-webkit-scrollbar", [
      `width:${SCROLLBAR_THICKNESS}`,
      `height:${SCROLLBAR_THICKNESS}`,
      `background:${SCROLLBAR_TRACK}`,
      "-webkit-backdrop-filter:blur(var(--glass-blur))",
      "backdrop-filter:blur(var(--glass-blur))",
    ]),
    block("::-webkit-scrollbar-track", ["background:transparent"]),
    // The line is the scrollbar's own edge: with nothing to scroll a scrollbar draws no track, but always itself.
    block("::-webkit-scrollbar:vertical", [`border-inline-start:${line}`, "border-radius:0"]),
    block("::-webkit-scrollbar:horizontal", [`border-block-start:${line}`, "border-radius:0"]),
    block("::-webkit-scrollbar-thumb", [
      ...thumbLook(variant, fill, tint, border),
      "background-clip:padding-box",
      "border:var(--scale-4) solid transparent",
      // Its painted corners follow the interface's: the border's room added to the radius.
      "border-radius:calc(var(--corner-radius) + var(--scale-4))",
    ]),
    ...(disabled
      ? []
      : [
          block(
            "::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active",
            thumbLook("filled", fill, tint, border),
          ),
        ]),
    block("::-webkit-scrollbar-thumb:vertical", [`border-inline-start-width:${SCROLLBAR_THUMB_GAP}`]),
    block("::-webkit-scrollbar-thumb:horizontal", [`border-block-start-width:${SCROLLBAR_THUMB_GAP}`]),
    block("::-webkit-scrollbar-button", ["display:none"]),
    block("::-webkit-scrollbar-button:single-button", [
      "display:block",
      "background-color:transparent",
      "background-repeat:no-repeat",
      "background-position:center",
    ]),
    block("::-webkit-scrollbar-button:single-button:vertical", [
      "height:var(--scale-16)",
      "background-size:var(--scale-8) var(--scale-4)",
    ]),
    block("::-webkit-scrollbar-button:single-button:horizontal", [
      "width:var(--scale-16)",
      "background-size:var(--scale-4) var(--scale-8)",
    ]),
    block("::-webkit-scrollbar-button:single-button:vertical:decrement", [scrollbarTriangle(mark, "135deg", "50% 0")]),
    block("::-webkit-scrollbar-button:single-button:vertical:increment", [
      scrollbarTriangle(mark, "-45deg", "50% 100%"),
    ]),
    block("::-webkit-scrollbar-button:single-button:horizontal:decrement", [scrollbarTriangle(mark, "45deg", "0 50%")]),
    block("::-webkit-scrollbar-button:single-button:horizontal:increment", [
      scrollbarTriangle(mark, "225deg", "100% 50%"),
    ]),
    block("::-webkit-scrollbar-corner", [`background:${SCROLLBAR_TRACK}`]),
  ];
}

const declare = (declarations: AxisDeclarations): Declarations =>
  Object.entries(declarations).map(([name, value]) => `--${name}:${value}`);

/**
 * Hovered or pressed: the box itself, or a box that follows the pressable box around it (`data-follow-pressable`: a
 * checkbox's mark in its label, a switch's track in its button), so the whole label turns it. At the weight of the
 * pseudo-class alone (`:where`), so pressed still beats hovered.
 */
const pointer = (pseudoClass: "hover" | "active") =>
  `:is(:${pseudoClass},[data-follow-pressable]:where([data-pressable]:${pseudoClass} *))`;

/** The icons' three corner versions (`@sharadox/icon-web-library`): a corner style shows its own, others the rounded one. */
const ICON_CORNERS = ["square", "rounded", "circle"] as const;

/** Which version of every icon a corner style shows: the one of its name, or the rounded one. */
function iconCorner(style: string): string[] {
  const shown = (ICON_CORNERS as readonly string[]).includes(style) ? style : "rounded";
  return ICON_CORNERS.map((corner) => `--icon-corner-${corner}:${corner === shown ? "inline" : "none"}`);
}

/**
 * One axis's rules: each value at rest, then hovered and pressed on interactive boxes. Only a box left to the pointer
 * (`data-state="index"`) turns when hovered or pressed, and a field also while it is typed in (its control focused);
 * a set state stays: `hover` looks hovered, `active` and `loading` pressed, `enabled` and `disabled` at rest. Hover
 * and pressed repeat the rest values under theirs, so a breakpoint's value replaces the base value's whole look.
 */
function axisRules(axis: Axis, breakpoint?: number): string[] {
  const rules: string[] = [];
  // When any value changes on hover, every value writes its hover rules: a breakpoint's value must beat the base
  // value's hover rules, which are more specific than its own rest rule.
  const stateful = Object.values(axis.values).some((value) => value.hover || value.active);
  for (const [name, value] of Object.entries(axis.values)) {
    const selector = select(axis.attribute, name, breakpoint);
    rules.push(block(selector, declare(value.rest)));
    const hover = declare({ ...value.rest, ...value.hover });
    const active = declare({ ...value.rest, ...value.hover, ...value.active });
    if (!stateful) continue;
    rules.push(block(`[data-interactive][data-state="hover"]${selector}`, hover));
    rules.push(
      media("(hover:hover)", [block(`[data-interactive][data-state="index"]${pointer("hover")}${selector}`, hover)]),
    );
    // A field being typed in (`:where`, so at the weight of held down) looks pressed too.
    const pressed = [
      '[data-state="active"]',
      '[data-state="loading"]',
      `[data-state="index"]${pointer("active")}`,
      '[data-state="index"]:where([data-field]):focus-within',
    ];
    rules.push(block(pressed.map((state) => `[data-interactive]${state}${selector}`).join(","), active));
  }
  return rules;
}

/** The rules that depend on an attribute's value, for the base attribute or one breakpoint's. */
function attributeRules(configuration: InterfaceConfiguration, breakpoint?: number): string[] {
  const { colorStyles, inheritColorStyles } = configuration;
  const rules = Object.keys(colorStyles).map((style) =>
    block(select("data-style-color", style, breakpoint), colorStyleDeclarations(configuration, style)),
  );
  const inherit = select("data-style-color", INHERIT_COLOR_STYLE, breakpoint);
  rules.push(block(inherit, colorStyleDeclarations(configuration, inheritColorStyles.light)));
  rules.push(
    media("(prefers-color-scheme:dark)", [
      block(inherit, colorStyleDeclarations(configuration, inheritColorStyles.dark)),
    ]),
  );
  for (const name of Object.keys(configuration.colors))
    rules.push(block(select("data-color", name, breakpoint), currentColor(name)));
  rules.push(block(select("data-color", INHERIT_COLOR, breakpoint), INHERITING));
  for (const name of [...Object.keys(configuration.colors), INHERIT_COLOR])
    rules.push(block(select("data-background-color", name, breakpoint), backing(name)));
  // Inside a filled box (its descendants, up to a piece floating out of it in the top layer), index, every piece's
  // color by default, is the text on its fill, as `inherit` is, so whatever is inside shows on it. After the colors,
  // at a color's weight, so a color set at a breakpoint still wins.
  const indexes = [select("data-color", "index"), ...(breakpoint ? [select("data-color", "index", breakpoint)] : [])];
  rules.push(
    `@scope (:where(${select("data-variant", "filled", breakpoint)})) to (:where([popover],dialog)){${block(
      `:where(:scope) :is(${indexes.join(",")})`,
      INHERITING,
    )}}`,
  );
  // Likewise inside a box that hands its color down whatever its variant (`data-index-inherits`: a dialog's panel).
  rules.push(
    `@scope (:where([data-index-inherits])) to (:where([popover],dialog)){${block(
      `:where(:scope) :is(${indexes.join(",")})`,
      INHERITING,
    )}}`,
  );
  // Each variant hands down its color at no weight (an inheriting child's own `inherit` wins): a filled one the text
  // on its fill, the others their color again, so one set at a breakpoint replaces a filled one.
  for (const name of Object.keys(VARIANT_AXIS.values))
    rules.push(
      block(
        `:where(${select("data-variant", name, breakpoint)})`,
        name === "filled" ? HANDED_DOWN_ON_FILL : HANDED_DOWN,
      ),
    );
  for (const name of Object.keys(configuration.cornerStyles))
    rules.push(
      block(select("data-style-corner", name, breakpoint), [
        `--corner-radius:var(--${name}-corner-radius)`,
        ...iconCorner(name),
      ]),
    );
  for (const name of Object.keys(configuration.lineStyles))
    rules.push(
      block(select("data-style-line", name, breakpoint), [
        `--line-style:var(--${name}-line-style)`,
        `--line-solid:var(--${name}-line-solid)`,
      ]),
    );
  for (const [name, size] of Object.entries(configuration.sizes))
    rules.push(
      block(
        select("data-size", name, breakpoint),
        Object.keys(size).map((key) => `--current-${key}:var(--size-${name}-${key})`),
      ),
    );
  for (const axis of boxAxes(configuration.scale, configuration.positions)) rules.push(...axisRules(axis, breakpoint));
  // A piece's free values (a grid's tracks, an image's ratio): the breakpoint's own replaces the base from its width.
  if (breakpoint)
    for (const name of RESPONSIVE_PROPERTIES)
      rules.push(block(`[${attribute(`data-${name}`, breakpoint)}]`, [`--${name}:var(--${name}-${breakpoint})`]));
  return rules;
}

/**
 * The whole interface as CSS, from its configuration alone. Each value has one source:
 * - the root holds the shared values, the scale, the breakpoints, every size (`--size-32-font-size`: each value of a
 *   size, named by its height), corner and line, and the defaults;
 * - each color style (`[data-style-color="black"]`, also on any element, and `inherit`, which follows the device) holds
 *   only its sources: the constant colors' channels and the colors it chooses;
 * - every scope derives every value of every color from them (`--red-color`, `--red-transparent-color`,
 *   `--red-border-color`, `--red-on-color`, `--red-color-paint`…), so switching a style changes only the sources;
 * - `[data-color="red"]` points a component's `--current-*` values at red, derived on the component, so overriding a
 *   shared value (an alpha) on one component changes only that component;
 * - `[data-color="inherit"]` follows the parent instead: every scope with a color hands its current color down
 *   (`--inherited-*`), a filled box the text on its fill, so the child always shows (a filled box of color `inherit`
 *   passes on what it was handed, not its own fill's text);
 * - `data-style-corner`, `data-style-line` and `data-size` switch their values the same way;
 * - every attribute has a version per breakpoint (`data-color-960`), mobile first.
 *
 * @example
 * <style>{interfaceStyleSheet(defineInterface({ colors: { brand: { of: "blue" } } }))}</style>
 */
export function interfaceStyleSheet(configuration: InterfaceConfiguration): string {
  const { defaultColorStyle, inheritColorStyles, breakpoints } = configuration;
  const root: Declarations = [
    ...configuration.scale.map((step) => `--scale-${step}:${step}px`),
    ...breakpoints.map((breakpoint) => `--breakpoint-${breakpoint}:${breakpoint}px`),
    ...Object.entries(configuration.values).map(([name, value]) => `--${name}:${value}`),
    ...Object.entries(configuration.cornerStyles).map(([name, radius]) => `--${name}-corner-radius:${radius}`),
    ...Object.entries(configuration.lineStyles).flatMap(([name, style]) => [
      `--${name}-line-style:${style}`,
      // Whether the line is whole: a gradient border is drawn only on whole lines.
      `--${name}-line-solid:${style === "solid" ? 1 : 0}`,
    ]),
    ...Object.entries(configuration.sizes).flatMap(([name, size]) =>
      Object.entries(size).map(([key, value]) => `--size-${name}-${key}:${value}`),
    ),
    `--corner-radius:var(--${configuration.defaultCornerStyle}-corner-radius)`,
    ...iconCorner(configuration.defaultCornerStyle),
    `--line-style:var(--${configuration.defaultLineStyle}-line-style)`,
    `--line-solid:var(--${configuration.defaultLineStyle}-line-solid)`,
    ...Object.keys(configuration.sizes[configuration.defaultSize]!).map(
      (key) => `--current-${key}:var(--size-${configuration.defaultSize}-${key})`,
    ),
  ];
  const inherit = defaultColorStyle === INHERIT_COLOR_STYLE;
  const starting = inherit ? inheritColorStyles.light : defaultColorStyle;
  const scope = [":root", "[data-style-color]", ...breakpoints.map((breakpoint) => `[data-style-color-${breakpoint}]`)];
  const colored = [":root", "[data-color]", ...breakpoints.map((breakpoint) => `[data-color-${breakpoint}]`)];
  const rules = [
    // A box's values stay on the box: one inside another starts plain, not with its parent's border or background.
    ...Object.entries(BOX_INITIAL_VALUES).map(
      ([name, value]) => `@property --${name}{syntax:"*";inherits:false;initial-value:${value}}`,
    ),
    // Every scope with a color hands it down to a child of color `inherit`, first and at no weight, so a variant's
    // (a filled box hands down the text on its fill) and the inheriting child's own win.
    block(`:where(${[...colored, ...scope.slice(1)].join(",")})`, HANDED_DOWN),
    // Every box with a variant starts with the index background, at no weight, so one given (at any breakpoint) wins.
    block(
      `:where(${["[data-variant]", ...breakpoints.map((breakpoint) => `[data-variant-${breakpoint}]`)].join(",")})`,
      declare(BACKGROUND_AXIS.values.index!.rest),
    ),
    // Every box with a variant (or a background color) paints its background in its own color, derived on it, at no
    // weight, so a background color given (at any breakpoint) wins.
    block(
      `:where(${["variant", "background-color"]
        .flatMap((name) => [`[data-${name}]`, ...breakpoints.map((breakpoint) => `[data-${name}-${breakpoint}]`)])
        .join(",")})`,
      BACKING_DEFAULTS,
    ),
    block(":root", root),
    block(`:root,${select("data-style-color", starting)}`, colorStyleDeclarations(configuration, starting)),
    ...attributeRules(configuration).filter((rule) => !rule.startsWith(`${select("data-style-color", starting)}{`)),
  ];
  if (inherit)
    rules.push(
      media("(prefers-color-scheme:dark)", [
        block(":root:not([data-style-color])", colorStyleDeclarations(configuration, inheritColorStyles.dark)),
      ]),
    );
  rules.push(
    block(scope.join(","), [
      ...Object.entries(configuration.colors).flatMap(([name, color]) => derivedDeclarations(name, color)),
    ]),
  );
  const styleScopes = scope.slice(1);
  rules.push(
    block(`:root,${styleScopes.map((selector) => `${selector}:not([data-color])`).join(",")}`, currentColor("index")),
  );
  const { horizontal, vertical } = configuration.defaultGlowPosition;
  rules.push(
    block(
      "[data-glow]:not([data-glow-horizontal])",
      declare(glowHorizontal(configuration.positions.horizontal[horizontal]!)),
    ),
    block("[data-glow]:not([data-glow-vertical])", declare(glowVertical(configuration.positions.vertical[vertical]!))),
  );
  rules.push(block([":root", "[data-color]", ...styleScopes].join(","), CURRENT));
  rules.push(...scrollbarRules(configuration.defaultScrollbar));
  for (const breakpoint of breakpoints)
    rules.push(media(`(min-width:${breakpoint}px)`, attributeRules(configuration, breakpoint)));
  // Last, so it wins over a background color given at any breakpoint (which points its gradients at its color's own).
  rules.push(block("[data-opaque-transparency]", OPAQUE_TRANSPARENCY));
  return rules.join("\n");
}
