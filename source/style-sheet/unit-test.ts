import { expect, test } from "vitest";
import { defineInterface } from "@sharadox/graphical-user-interface-web-library/interface-configuration";
import { interfaceStyleSheet } from "@sharadox/graphical-user-interface-web-library/style-sheet";

const sheet = interfaceStyleSheet(defineInterface());
/** The declarations of the first rule whose selector is exactly `selector`, as `name:value` strings. */
const rule = (css: string, selector: string) => {
  const start = css.indexOf(`${selector}{`);
  if (start === -1) throw new Error(`no rule ${selector}`);
  const body = css.slice(start + selector.length + 1, css.indexOf("}", start));
  return body.split(";");
};
/** Whether `fragment` is inside the rules for one breakpoint. */
const inBreakpoint = (width: number, fragment: string) => {
  const start = sheet.indexOf(`@media (min-width:${width}px){`);
  const end = sheet.indexOf("@media (min-width:", start + 1);
  const at = sheet.indexOf(fragment, start);
  return start !== -1 && at !== -1 && (end === -1 || at < end);
};
const SCOPE = ":root,[data-style-color],[data-style-color-640],[data-style-color-960],[data-style-color-1280]";

const TRACK =
  "rgb(var(--background-background-color-rgb) / calc(100% - var(--background-transparent-active-color-rgb-alpha)))";

test("scrollbars, the page's and every scrolling box's: a floating surface, the thumb brand, transparent and active", () => {
  // Chromium and Safari draw the WebKit scrollbar, with its line; only browsers without it take the standard properties
  // (in Chromium they would switch the WebKit scrollbar off). Those can't draw buttons, the line or the gaps: the thumb
  // in its tint, on the track's background.
  expect(sheet).toContain(
    `@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:var(--brand-transparent-active-color) ${TRACK}}}`,
  );
  // The page always shows its scrollbar, with its line, even with nothing to scroll (at no weight: a scroll lock wins).
  expect(rule(sheet, ":where(html)")).toEqual(["overflow-y:scroll"]);
  // Held still (`useScrollLock`), the page can't scroll at all, whatever clears the root's own overflow (the phone
  // menu's own lock): its overflow hidden above anything but another important rule, its gutter kept so nothing moves.
  expect(rule(sheet, ":root[data-scroll-locked]")).toEqual(["overflow:hidden !important"]);
  // Only a scrollbar that takes room keeps its gutter: where scrollbars float over the page (phones, overlay
  // scrollbars) a kept gutter would be an empty strip that pushes the page and every fixed piece (a drawer) aside.
  // The gutter keeps the track's look without its thumb: the root's background (all a browser paints there) is the
  // track's color laid over the page's own color (measured by the lock).
  expect(rule(sheet, ':root[data-scroll-locked="scrollbar"]')).toEqual([
    "scrollbar-gutter:stable",
    "background-color:color-mix(in srgb, rgb(var(--background-background-color-rgb)) calc(100% - var(--background-transparent-active-color-rgb-alpha)), var(--scroll-lock-canvas-color))",
  ]);
  // The lock's stand-in draws the scrollbar's line along the gutter, just inside the screen: out of the pointer's way,
  // over the whole height, nothing of the browser's popover look.
  expect(rule(sheet, "[data-scroll-lock-line]")).toEqual([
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
  ]);
  // Only where the scrollbar has its line (the WebKit scrollbar), on the gutter's side, over the gutter's color (as
  // the scrollbar's line is over its track), whatever is open over the page under it.
  const gutter =
    "background:color-mix(in srgb, rgb(var(--background-background-color-rgb)) calc(100% - var(--background-transparent-active-color-rgb-alpha)), var(--scroll-lock-canvas-color))";
  expect(sheet).toContain(
    "@supports selector(::-webkit-scrollbar){" +
      `[data-scroll-lock-line=right]{left:auto;border-left:var(--line-thickness) var(--line-style) var(--brand-border-color);${gutter}}` +
      `[data-scroll-lock-line=left]{right:auto;border-right:var(--line-thickness) var(--line-style) var(--brand-border-color);${gutter}}}`,
  );
  // Room for the line, the thumb and a 4px gap on either side of it. Its background is a floating piece's: the
  // background color's pressed tint with opaque transparency (15% mirrored to 85%), glassed.
  expect(rule(sheet, "::-webkit-scrollbar")).toEqual([
    "width:calc(var(--scale-16) + var(--line-thickness))",
    "height:calc(var(--scale-16) + var(--line-thickness))",
    `background:${TRACK}`,
    "-webkit-backdrop-filter:blur(var(--glass-blur))",
    "backdrop-filter:blur(var(--glass-blur))",
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-track")).toEqual(["background:transparent"]);
  // The line is the scrollbar's own edge, not its track's or its buttons': a scrollbar with nothing to scroll (the page
  // always shows one) draws no track in every browser, but it is always drawn itself, so its line always shows, along
  // its whole length, past the buttons. In the color's border color, like an outlined box's border; never curved.
  expect(rule(sheet, "::-webkit-scrollbar:vertical")).toEqual([
    "border-inline-start:var(--line-thickness) var(--line-style) var(--brand-border-color)",
    "border-radius:0",
  ]);
  expect(rule(sheet, "::-webkit-scrollbar:horizontal")).toEqual([
    "border-block-start:var(--line-thickness) var(--line-style) var(--brand-border-color)",
    "border-radius:0",
  ]);
  expect(sheet).not.toContain("::-webkit-scrollbar-track:vertical{");
  expect(sheet).not.toContain("::-webkit-scrollbar-track:horizontal{");
  // The thumb keeps 4px from the line, from the page's edge and from the buttons: a see-through border it doesn't paint.
  // Transparent and active: the color's pressed tint, no outline, its corners the interface's.
  expect(rule(sheet, "::-webkit-scrollbar-thumb")).toEqual([
    "background-color:var(--brand-transparent-active-color)",
    "box-shadow:none",
    "background-clip:padding-box",
    "border:var(--scale-4) solid transparent",
    "border-radius:calc(var(--corner-radius) + var(--scale-4))",
  ]);
  // Hovered and while grabbed, only the thumb turns filled: the color's fill, no outline. The track stays.
  expect(rule(sheet, "::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active")).toEqual([
    "background-color:var(--brand-background-color)",
    "box-shadow:none",
  ]);
  expect(sheet).not.toContain("::-webkit-scrollbar-track:hover");
  expect(rule(sheet, "::-webkit-scrollbar-thumb:vertical")).toEqual([
    "border-inline-start-width:calc(var(--scale-4) + var(--line-thickness))",
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-thumb:horizontal")).toEqual([
    "border-block-start-width:calc(var(--scale-4) + var(--line-thickness))",
  ]);
  // One button at each end, square, the line running past it, with a small triangle in the color's border color.
  expect(rule(sheet, "::-webkit-scrollbar-button")).toEqual(["display:none"]);
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button")).toEqual([
    "display:block",
    "background-color:transparent",
    "background-repeat:no-repeat",
    "background-position:center",
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button:vertical")).toEqual([
    "height:var(--scale-16)",
    "background-size:var(--scale-8) var(--scale-4)",
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button:horizontal")).toEqual([
    "width:var(--scale-16)",
    "background-size:var(--scale-4) var(--scale-8)",
  ]);
  const triangle = (from: string, at: string) =>
    `background-image:conic-gradient(from ${from} at ${at}, var(--brand-border-color) 90deg, transparent 0)`;
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button:vertical:decrement")).toEqual([
    triangle("135deg", "50% 0"),
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button:vertical:increment")).toEqual([
    triangle("-45deg", "50% 100%"),
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button:horizontal:decrement")).toEqual([
    triangle("45deg", "0 50%"),
  ]);
  expect(rule(sheet, "::-webkit-scrollbar-button:single-button:horizontal:increment")).toEqual([
    triangle("225deg", "100% 50%"),
  ]);
  // The corner between two scrollbars is the same surface.
  expect(rule(sheet, "::-webkit-scrollbar-corner")).toEqual([`background:${TRACK}`]);
});

test("the scrollbars take any color, variant and state the configuration gives them", () => {
  const filled = interfaceStyleSheet(defineInterface({ defaultScrollbar: { color: "red", variant: "filled" } }));
  // Filled: the color's fill at rest, and the same on hover; the triangles in its fill too.
  expect(rule(filled, "::-webkit-scrollbar-thumb")).toEqual([
    "background-color:var(--red-background-color)",
    "box-shadow:none",
    "background-clip:padding-box",
    "border:var(--scale-4) solid transparent",
    "border-radius:calc(var(--corner-radius) + var(--scale-4))",
  ]);
  expect(rule(filled, "::-webkit-scrollbar:vertical")).toEqual([
    "border-inline-start:var(--line-thickness) var(--line-style) var(--red-border-color)",
    "border-radius:0",
  ]);
  expect(filled).toContain("var(--red-background-color) 90deg");
  expect(filled).toContain(`scrollbar-color:var(--red-background-color) ${TRACK}`);
  // Outlined and enabled: its outline, no background at rest; filled when hovered.
  const outlined = interfaceStyleSheet(
    defineInterface({ defaultScrollbar: { variant: "outlined", state: "enabled" } }),
  );
  expect(rule(outlined, "::-webkit-scrollbar-thumb").slice(0, 2)).toEqual([
    "background-color:transparent",
    "box-shadow:inset 0 0 0 var(--line-thickness) var(--brand-border-color)",
  ]);
  expect(outlined).toContain(`scrollbar-color:var(--brand-border-color) ${TRACK}`);
  expect(rule(outlined, "::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active")).toEqual([
    "background-color:var(--brand-background-color)",
    "box-shadow:none",
  ]);
  // Outlined and hovered: its outline on its hover tint.
  const hovered = interfaceStyleSheet(defineInterface({ defaultScrollbar: { variant: "outlined", state: "hover" } }));
  expect(rule(hovered, "::-webkit-scrollbar-thumb").slice(0, 2)).toEqual([
    "background-color:var(--brand-transparent-hover-color)",
    "box-shadow:inset 0 0 0 var(--line-thickness) var(--brand-border-color)",
  ]);
  // Transparent: each state its tint (none enabled or left to the pointer, only the line and the triangles).
  for (const [state, tint] of [
    ["index", "transparent"],
    ["enabled", "transparent"],
    ["hover", "var(--brand-transparent-hover-color)"],
    ["active", "var(--brand-transparent-active-color)"],
    ["loading", "var(--brand-transparent-active-color)"],
  ] as const) {
    const set = interfaceStyleSheet(defineInterface({ defaultScrollbar: { state } }));
    expect(rule(set, "::-webkit-scrollbar-thumb").slice(0, 2)).toEqual([`background-color:${tint}`, "box-shadow:none"]);
    expect(rule(set, "::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active")).toHaveLength(2);
  }
  // Without a tint, the standard thumb is drawn in the border color.
  expect(interfaceStyleSheet(defineInterface({ defaultScrollbar: { state: "enabled" } }))).toContain(
    `scrollbar-color:var(--brand-border-color) ${TRACK}`,
  );
  // Disabled: every color at the disabled opacity, and the thumb never turns.
  const disabled = interfaceStyleSheet(
    defineInterface({ defaultScrollbar: { variant: "outlined", state: "disabled" } }),
  );
  const faded = "color-mix(in srgb, var(--brand-border-color) var(--disabled-opacity), transparent)";
  expect(rule(disabled, "::-webkit-scrollbar-thumb").slice(0, 2)).toEqual([
    "background-color:transparent",
    `box-shadow:inset 0 0 0 var(--line-thickness) ${faded}`,
  ]);
  expect(rule(disabled, "::-webkit-scrollbar:vertical")[0]).toBe(
    `border-inline-start:var(--line-thickness) var(--line-style) ${faded}`,
  );
  expect(disabled).not.toContain("::-webkit-scrollbar-thumb:hover");
});

test("shared values, the scale, sizes, corners and lines sit once on the root", () => {
  const root = rule(sheet, ":root");
  expect(root).toEqual(
    expect.arrayContaining([
      "--scale-0:0px",
      "--scale-10:10px",
      "--scale-14:14px",
      "--scale-128:128px",
      "--breakpoint-640:640px",
      "--transparent-color-rgb-alpha:15%",
      "--gradient-angle:90deg",
      "--glow-size:max(var(--scale-64), calc(60cqw + 60cqh))",
      "--line-line-solid:1",
      "--dashed-line-solid:0",
      "--line-solid:var(--line-line-solid)",
      "--transparent-hover-color-rgb-alpha:var(--transparent-color-rgb-alpha)",
      "--square-corner-radius:0px",
      "--circle-corner-radius:24px",
      // The space between the elements inside a section (an icon and its words), and in running text.
      "--element-gap:var(--scale-8)",
      "--inline-element-gap:var(--scale-4)",
      "--dashed-line-style:dashed",
      // Each size's values, named by the size's height in pixels.
      "--size-16-minimum-size:var(--scale-16)",
      "--size-16-font-size:var(--scale-10)",
      "--size-24-minimum-size:var(--scale-24)",
      "--size-24-font-size:var(--scale-12)",
      "--size-32-font-size:var(--scale-14)",
      "--size-48-minimum-size:48px",
      "--size-48-font-size:var(--scale-16)",
      "--corner-radius:var(--rounded-corner-radius)",
      "--line-style:var(--line-line-style)",
      "--current-minimum-size:var(--size-32-minimum-size)",
      "--current-font-size:var(--size-32-font-size)",
    ]),
  );
});

test("a color style holds only the sources: each constant color's channels and the colors chosen per style", () => {
  const white = rule(sheet, ':root,[data-style-color="white"]');
  expect(white).toEqual(
    expect.arrayContaining([
      "color-scheme:light",
      "--red-color-rgb:220 38 38",
      "--middleground-color-rgb:94 94 94",
      "--foreground-color-rgb:var(--black-color-rgb)",
      "--foreground-color-gradient:var(--black-color-gradient)",
      "--foreground-transparent-hover-color-gradient:var(--black-transparent-hover-color-gradient)",
      "--foreground-color-gradient-weight:var(--black-color-gradient-weight)",
      "--foreground-text-fill:var(--black-text-fill)",
      "--foreground-hover-color-rgb:var(--black-hover-color-rgb)",
      "--foreground-active-color-rgb:var(--black-active-color-rgb)",
      "--foreground-background-color-rgb:var(--black-background-color-rgb)",
      "--foreground-border-color-rgb:var(--black-border-color-rgb)",
      "--background-color-rgb:var(--white-color-rgb)",
      "--background-on-color-rgb:var(--white-on-color-rgb)",
    ]),
  );
  // Set on the reference itself, so it is in the scope's formulas, not in the style.
  expect(white).not.toContain("--foreground-on-color-rgb:var(--black-on-color-rgb)");
  // The focus ring is one color outside every box, not a ring per fill.
  expect(sheet).not.toMatch(/-focus-color-rgb:var\(--(brand|background|foreground)-color-rgb\)/);
  const black = rule(sheet, '[data-style-color="black"]');
  expect(black).toEqual(
    expect.arrayContaining([
      "color-scheme:dark",
      "--red-color-rgb:255 69 58",
      "--foreground-color-rgb:var(--white-color-rgb)",
    ]),
  );
});

test("inherit follows the device, on the page and in any scope", () => {
  expect(sheet).toContain('[data-style-color="inherit"]{color-scheme:light;--black-color-rgb:0 0 0;');
  expect(sheet).toContain('@media (prefers-color-scheme:dark){[data-style-color="inherit"]{color-scheme:dark;');
  expect(sheet).toContain("@media (prefers-color-scheme:dark){:root:not([data-style-color]){color-scheme:dark;");
});

test("a page that starts on a fixed color style puts that style on the root", () => {
  const black = interfaceStyleSheet(defineInterface({ defaultColorStyle: "black" }));
  expect(black).toContain(':root,[data-style-color="black"]{color-scheme:dark;');
  expect(black).not.toContain(":root:not([data-style-color])");
});

test("every scope derives every value of every color from its sources", () => {
  const scope = rule(sheet, SCOPE);
  expect(scope).toEqual(
    expect.arrayContaining([
      "--red-color-rgb-alpha:var(--color-rgb-alpha)",
      "--red-color:rgb(var(--red-color-rgb) / var(--red-color-rgb-alpha))",
      // Its parts: itself, unless it names another color; pressed is as hovered, the border as the background.
      "--red-on-color-rgb:var(--foreground-color-rgb)",
      "--red-hover-color-rgb:var(--red-color-rgb)",
      "--red-active-color-rgb:var(--red-hover-color-rgb)",
      "--red-background-color-rgb:var(--red-color-rgb)",
      "--red-border-color-rgb:var(--red-background-color-rgb)",
      "--red-on-color:rgb(var(--red-on-color-rgb))",
      "--red-hover-color:rgb(var(--red-hover-color-rgb) / var(--red-color-rgb-alpha))",
      "--red-active-color:rgb(var(--red-active-color-rgb) / var(--red-color-rgb-alpha))",
      "--red-background-color:rgb(var(--red-background-color-rgb) / var(--red-color-rgb-alpha))",
      "--red-transparent-color-rgb-alpha:var(--transparent-color-rgb-alpha)",
      "--red-transparent-color:rgb(var(--red-background-color-rgb) / var(--red-transparent-color-rgb-alpha))",
      "--red-transparent-hover-color-rgb-alpha:var(--transparent-hover-color-rgb-alpha)",
      "--red-transparent-hover-color:rgb(var(--red-background-color-rgb) / var(--red-transparent-hover-color-rgb-alpha))",
      "--red-transparent-active-color-rgb-alpha:var(--transparent-active-color-rgb-alpha)",
      "--red-transparent-active-color:rgb(var(--red-background-color-rgb) / var(--red-transparent-active-color-rgb-alpha))",
      "--red-border-color:rgb(var(--red-border-color-rgb) / var(--red-transparent-color-rgb-alpha))",
      "--red-color-paint:var(--red-color-gradient, linear-gradient(var(--red-color), var(--red-color)))",
      "--red-color-gradient-weight:0%",
      "--red-color-gradient-display:none",
      "--red-text-fill:currentcolor",
      "--red-text-clip:border-box",
      // The focus ring: a color like any other, magenta by default.
      "--focus-color-rgb:var(--magenta-color-rgb)",
      "--focus-color:rgb(var(--focus-color-rgb) / var(--focus-color-rgb-alpha))",
      // Middleground has no exceptions.
      "--middleground-hover-color-rgb:var(--middleground-color-rgb)",
      "--middleground-background-color-rgb:var(--middleground-color-rgb)",
      // Index: middleground, foreground when hovered and pressed, on foreground's fill and border.
      "--index-color-rgb:var(--middleground-color-rgb)",
      "--index-on-color-rgb:var(--background-color-rgb)",
      "--index-hover-color-rgb:var(--foreground-color-rgb)",
      "--index-active-color-rgb:var(--index-hover-color-rgb)",
      "--index-background-color-rgb:var(--foreground-color-rgb)",
      "--index-border-color-rgb:var(--foreground-color-rgb)",
      // The rainbow: the six hues at each alpha, foreground where one flat color is needed.
      "--rainbow-color-rgb:var(--foreground-color-rgb)",
      "--rainbow-on-color-rgb:var(--foreground-color-rgb)",
      "--rainbow-background-color-rgb:var(--foreground-background-color-rgb)",
      "--rainbow-gradient-angle:var(--gradient-angle)",
      "--rainbow-color-gradient:linear-gradient(var(--rainbow-gradient-angle), rgb(var(--red-color-rgb) / var(--rainbow-color-rgb-alpha)), rgb(var(--yellow-color-rgb) / var(--rainbow-color-rgb-alpha)), rgb(var(--green-color-rgb) / var(--rainbow-color-rgb-alpha)), rgb(var(--cyan-color-rgb) / var(--rainbow-color-rgb-alpha)), rgb(var(--blue-color-rgb) / var(--rainbow-color-rgb-alpha)), rgb(var(--magenta-color-rgb) / var(--rainbow-color-rgb-alpha)))",
      "--rainbow-transparent-color-gradient:linear-gradient(var(--rainbow-gradient-angle), rgb(var(--red-color-rgb) / var(--rainbow-transparent-color-rgb-alpha)), rgb(var(--yellow-color-rgb) / var(--rainbow-transparent-color-rgb-alpha)), rgb(var(--green-color-rgb) / var(--rainbow-transparent-color-rgb-alpha)), rgb(var(--cyan-color-rgb) / var(--rainbow-transparent-color-rgb-alpha)), rgb(var(--blue-color-rgb) / var(--rainbow-transparent-color-rgb-alpha)), rgb(var(--magenta-color-rgb) / var(--rainbow-transparent-color-rgb-alpha)))",
      "--rainbow-color-gradient-weight:100%",
      "--rainbow-color-gradient-display:block",
      "--rainbow-text-fill:transparent",
      "--rainbow-text-clip:text",
      // Text on black is white, on white black, on foreground and brand the background.
      "--black-on-color-rgb:var(--white-color-rgb)",
      "--white-on-color-rgb:var(--black-color-rgb)",
      "--foreground-on-color-rgb:var(--background-color-rgb)",
      // References: everything from the color they point to, unless they set it.
      "--brand-color-rgb:var(--foreground-color-rgb)",
      "--brand-color-gradient:var(--foreground-color-gradient)",
      "--brand-on-color-rgb:var(--background-color-rgb)",
      "--brand-hover-color-rgb:var(--foreground-hover-color-rgb)",
      "--brand-active-color-rgb:var(--foreground-active-color-rgb)",
      "--brand-background-color-rgb:var(--foreground-background-color-rgb)",
      "--brand-border-color-rgb:var(--foreground-border-color-rgb)",
      "--brand-transparent-color-gradient:var(--foreground-transparent-color-gradient)",
      "--brand-color-gradient-display:var(--foreground-color-gradient-display)",
      "--error-on-color-rgb:var(--red-on-color-rgb)",
    ]),
  );
  expect(scope.join(";")).not.toMatch(/filled-hover|--red-transparent-color-rgb:|--red-focus-color/);
  // A brand points the ring at another color.
  const blue = interfaceStyleSheet(defineInterface({ colors: { focus: { of: "blue" } } }));
  expect(rule(blue, SCOPE)).toContain("--focus-color-rgb:var(--blue-color-rgb)");
});

test("a component's color points the current values at that color, and the current values are derived on it", () => {
  expect(rule(sheet, '[data-color="red"]')).toEqual([
    "--current-color-rgb:var(--red-color-rgb)",
    "--current-on-color-rgb:var(--red-on-color-rgb)",
    "--current-hover-color-rgb:var(--red-hover-color-rgb)",
    "--current-active-color-rgb:var(--red-active-color-rgb)",
    "--current-background-color-rgb:var(--red-background-color-rgb)",
    "--current-border-color-rgb:var(--red-border-color-rgb)",
    "--current-highlight-color-rgb:var(--red-highlight-color-rgb)",
    "--current-color-gradient:var(--red-color-gradient)",
    "--current-transparent-color-gradient:var(--red-transparent-color-gradient)",
    "--current-transparent-hover-color-gradient:var(--red-transparent-hover-color-gradient)",
    "--current-transparent-active-color-gradient:var(--red-transparent-active-color-gradient)",
    "--current-opaque-transparent-color-gradient:var(--red-opaque-transparent-color-gradient)",
    "--current-opaque-transparent-hover-color-gradient:var(--red-opaque-transparent-hover-color-gradient)",
    "--current-opaque-transparent-active-color-gradient:var(--red-opaque-transparent-active-color-gradient)",
    "--current-color-gradient-weight:var(--red-color-gradient-weight)",
    "--current-color-gradient-display:var(--red-color-gradient-display)",
    "--current-text-fill:var(--red-text-fill)",
    "--current-text-clip:var(--red-text-clip)",
    "--current-icon-paint:var(--red-icon-paint)",
  ]);
  expect(rule(sheet, `:root,[data-color],${SCOPE.slice(6)}`)).toEqual(
    expect.arrayContaining([
      "--current-color:rgb(var(--current-color-rgb) / var(--current-color-rgb-alpha))",
      "--current-transparent-hover-color:rgb(var(--current-background-color-rgb) / var(--current-transparent-hover-color-rgb-alpha))",
      "--current-border-color:rgb(var(--current-border-color-rgb) / var(--current-transparent-color-rgb-alpha))",
      "--current-color-paint:var(--current-color-gradient, linear-gradient(var(--current-color), var(--current-color)))",
      "--current-active-color:rgb(var(--current-active-color-rgb) / var(--current-color-rgb-alpha))",
      "--current-highlight-color:rgb(var(--current-highlight-color-rgb) / var(--current-transparent-color-rgb-alpha))",
    ]),
  );
  // Only formulas there: the flags and parts come from the color.
  expect(rule(sheet, `:root,[data-color],${SCOPE.slice(6)}`).join(";")).not.toMatch(
    /--current-(text-fill|color-gradient-weight|hover-color-rgb):/,
  );
});

test("gradients, corners, lines and sizes switch only their sources, at every breakpoint", () => {
  const gold = interfaceStyleSheet(
    defineInterface({
      colors: {
        "gold-light": { rgb: { white: "212 175 90", black: "240 213 138" } },
        gold: { rgb: { white: "180 140 60", black: "212 175 90" }, gradient: ["gold", "gold-light"] },
      },
    }),
  );
  expect(rule(gold, SCOPE)).toContain(
    "--gold-color-gradient:linear-gradient(var(--gold-gradient-angle), rgb(var(--gold-color-rgb) / var(--gold-color-rgb-alpha)), rgb(var(--gold-light-color-rgb) / var(--gold-color-rgb-alpha)))",
  );
  // A corner style switches its radius, and the icons' version of the same name.
  expect(rule(sheet, '[data-style-corner="circle"]')).toEqual([
    "--corner-radius:var(--circle-corner-radius)",
    "--icon-corner-square:none",
    "--icon-corner-rounded:none",
    "--icon-corner-circle:inline",
  ]);
  expect(rule(sheet, '[data-style-line="dashed"]')).toEqual([
    "--line-style:var(--dashed-line-style)",
    "--line-solid:var(--dashed-line-solid)",
  ]);
  for (const size of [16, 24, 32, 48])
    expect(rule(sheet, `[data-size="${size}"]`)).toEqual(
      expect.arrayContaining([
        `--current-minimum-size:var(--size-${size}-minimum-size)`,
        `--current-font-size:var(--size-${size}-font-size)`,
        `--current-section-padding:var(--size-${size}-section-padding)`,
      ]),
    );
  expect(inBreakpoint(640, '[data-style-color-640="black"]{color-scheme:dark;')).toBe(true);
  expect(inBreakpoint(960, '[data-color-960="red"]{--current-color-rgb:var(--red-color-rgb);')).toBe(true);
  expect(
    inBreakpoint(
      1280,
      '[data-style-corner-1280="square"]{--corner-radius:var(--square-corner-radius);--icon-corner-square:inline;--icon-corner-rounded:none;--icon-corner-circle:none}',
    ),
  ).toBe(true);
  expect(inBreakpoint(640, '[data-size-640="48"]{--current-minimum-size:var(--size-48-minimum-size);')).toBe(true);
  expect(inBreakpoint(640, '[data-size-960="48"]')).toBe(false);
});

test("a style scope without its own color wears index, derived again inside it", () => {
  const withoutColor = SCOPE.slice(6)
    .split(",")
    .map((selector) => `${selector}:not([data-color])`);
  expect(rule(sheet, `:root,${withoutColor.join(",")}`)).toEqual(
    expect.arrayContaining([
      "--current-color-rgb:var(--index-color-rgb)",
      "--current-color-gradient:var(--index-color-gradient)",
      "--current-text-fill:var(--index-text-fill)",
    ]),
  );
});

test("each variant sets the box's values at rest, on hover and while pressed, forced or real", () => {
  expect(rule(sheet, '[data-variant="filled"]')).toEqual(
    expect.arrayContaining([
      // Its fill, as its background axis says (the fill itself unless it has none).
      "--box-background:var(--box-fill-color)",
      "--box-background-image:var(--box-fill-image)",
      "--box-text-color:var(--current-on-color)",
      "--box-text-paint:none",
      "--box-text-fill:currentcolor",
      "--box-text-clip:border-box",
      // No border at all: its width is padding instead, so it is as big as an outlined box.
      "--box-border-thickness:0px",
      "--box-edge-thickness:calc(var(--box-outline-drawn) * var(--line-thickness))",
      "--box-ring-display:none",
      // Its inner glow is in the text's color.
      "--box-glow-paint:linear-gradient(var(--current-on-color), var(--current-on-color))",
      // A title on its fill is in the fill's text color.
      "--box-title-color:var(--current-on-color)",
    ]),
  );
  // Filled never changes when hovered or pressed: it looks exactly as at rest (only the cursor tells it is clickable).
  const filledAtRest = rule(sheet, '[data-variant="filled"]');
  expect(rule(sheet, '[data-interactive][data-state="hover"][data-variant="filled"]')).toEqual(filledAtRest);
  expect(
    rule(
      sheet,
      '[data-interactive][data-state="active"][data-variant="filled"],[data-interactive][data-state="loading"][data-variant="filled"],[data-interactive][data-state="index"]:is(:active,[data-follow-pressable]:where([data-pressable]:active *))[data-variant="filled"],[data-interactive][data-state="index"]:where([data-field]):focus-within[data-variant="filled"]',
    ),
  ).toEqual(filledAtRest);
  expect(rule(sheet, '[data-variant="outlined"]')).toEqual(
    expect.arrayContaining([
      // At rest, the background axis's resting tint (none unless a background color is given).
      "--box-background:var(--box-tint-rest-color)",
      "--box-background-image:var(--box-tint-rest-image)",
      "--box-text-color:var(--current-color)",
      "--box-border-thickness:var(--box-edge-thickness)",
      "--box-edge-thickness:calc(var(--box-outline-drawn) * var(--line-thickness))",
      "--box-border-color:var(--current-border-color)",
      // Glassed only where the background axis gives it a background at rest.
      "--box-backdrop:var(--box-tint-rest-backdrop)",
      // A line of text fits inside the minimum size, so a box is exactly 16, 32 or 48 pixels tall.
      "--box-line-limit:calc(var(--current-minimum-size) - 2 * var(--line-thickness))",
      "--box-glow-paint:var(--current-color-paint)",
      "--box-title-color:var(--current-active-color)",
      // A gradient color paints its text and its border with the gradient.
      "--box-text-paint:var(--current-color-gradient, none)",
      "--box-text-fill:var(--current-text-fill)",
      "--box-text-clip:var(--current-text-clip)",
      "--box-border-paint:var(--current-transparent-color-gradient, none)",
      "--box-border-gradient-weight:var(--current-color-gradient-weight)",
      "--box-ring-display:var(--current-color-gradient-display)",
    ]),
  );
  const hover = '[data-interactive][data-state="hover"][data-variant="outlined"]';
  expect(rule(sheet, hover)).toEqual(
    expect.arrayContaining([
      "--box-background:var(--box-tint-hover-color)",
      "--box-background-image:var(--box-tint-hover-image)",
      "--box-text-color:var(--current-hover-color)",
      "--box-border-color:var(--current-border-color)",
      "--box-backdrop:var(--box-tint-hover-backdrop)",
    ]),
  );
  // Only a box left to the pointer (state index) turns on hover; a set state stays as it is. A box that follows the
  // pressable box around it (a checkbox's mark in its label, a switch's track in its button) turns with it, at the
  // same weight (`:where`), so pressed still beats hovered.
  expect(
    rule(
      sheet,
      '@media (hover:hover){[data-interactive][data-state="index"]:is(:hover,[data-follow-pressable]:where([data-pressable]:hover *))[data-variant="outlined"]',
    ),
  ).toContain("--box-background-image:var(--box-tint-hover-image)");
  expect(sheet).not.toContain('[data-state="enabled"]:hover');
  expect(sheet).not.toContain('[data-state="none"]');
  // Pressed: set active or loading, held down, or a field being typed in (its control focused), at the same weight as
  // held down (`:where`), so a set state still stays.
  const pressed =
    '[data-interactive][data-state="active"][data-variant="transparent"],[data-interactive][data-state="loading"][data-variant="transparent"],[data-interactive][data-state="index"]:is(:active,[data-follow-pressable]:where([data-pressable]:active *))[data-variant="transparent"],[data-interactive][data-state="index"]:where([data-field]):focus-within[data-variant="transparent"]';
  expect(rule(sheet, pressed)).toEqual(
    expect.arrayContaining([
      "--box-background-image:var(--box-tint-active-image)",
      "--box-text-color:var(--current-active-color)",
      "--box-backdrop:var(--box-tint-active-backdrop)",
      "--box-border-thickness:0px",
      "--box-edge-thickness:calc(var(--box-outline-drawn) * var(--line-thickness))",
      "--box-border-paint:none",
    ]),
  );
  expect(rule(sheet, '[data-variant="inline"]')).toEqual(
    expect.arrayContaining([
      "--box-display:inline-flex",
      "--box-section-padding:0px",
      "--box-border-thickness:0px",
      "--box-edge-thickness:0px",
      "--box-minimum-size:0px",
      "--box-line-limit:10000px",
      // In running text: its sections sit at the inline gap from its text.
      "--box-inline:1",
    ]),
  );
  for (const variant of ["filled", "outlined", "transparent"])
    expect(rule(sheet, `[data-variant="${variant}"]`)).toContain("--box-inline:0");
  // Inline takes its own tints from the background axis (none), in every state.
  expect(rule(sheet, '[data-variant="inline"]')).toEqual(
    expect.arrayContaining([
      "--box-background:var(--box-inline-tint-rest-color)",
      "--box-background-image:var(--box-inline-tint-rest-image)",
      "--box-backdrop:var(--box-inline-tint-rest-backdrop)",
    ]),
  );
  expect(rule(sheet, '[data-interactive][data-state="hover"][data-variant="inline"]')).toEqual(
    expect.arrayContaining([
      "--box-background:var(--box-inline-tint-hover-color)",
      "--box-background-image:var(--box-inline-tint-hover-image)",
      "--box-backdrop:var(--box-inline-tint-hover-backdrop)",
      "--box-text-color:var(--current-hover-color)",
    ]),
  );
  // Having no background is the background axis's, not a variant.
  expect(sheet).not.toContain("no-background");
  expect(sheet).toContain('@property --box-inline{syntax:"*";inherits:false;initial-value:0}');
  expect(inBreakpoint(960, '[data-interactive][data-state="hover"][data-variant-960="filled"]{')).toBe(true);
});

test("the background axis: the variant's own tints (index) or none in any state", () => {
  const tint = (state: string) =>
    `color-mix(in srgb, transparent var(--backing-color-gradient-weight), var(--backing-${state}-color))`;
  const index = rule(sheet, '[data-background="index"]');
  expect(index).toEqual([
    "--box-fill-color:var(--backing-background-color)",
    "--box-fill-image:var(--backing-color-gradient, none)",
    "--box-tint-rest-color:var(--backing-rest-color)",
    "--box-tint-rest-image:var(--backing-rest-image)",
    "--box-tint-rest-backdrop:var(--backing-rest-backdrop)",
    `--box-tint-hover-color:${tint("transparent-hover")}`,
    "--box-tint-hover-image:var(--backing-transparent-hover-color-gradient, none)",
    "--box-tint-hover-backdrop:blur(var(--glass-blur))",
    `--box-tint-active-color:${tint("transparent-active")}`,
    "--box-tint-active-image:var(--backing-transparent-active-color-gradient, none)",
    "--box-tint-active-backdrop:blur(var(--glass-blur))",
    // Inline has no background of its own.
    ...["rest", "hover", "active"].flatMap((state) => [
      `--box-inline-tint-${state}-color:transparent`,
      `--box-inline-tint-${state}-image:none`,
      `--box-inline-tint-${state}-backdrop:none`,
    ]),
  ]);
  // Every box with a variant starts with index's, at no weight, so a background given (at any breakpoint) wins.
  expect(rule(sheet, ":where([data-variant],[data-variant-640],[data-variant-960],[data-variant-1280])")).toEqual(
    index,
  );
  // None: no fill and no tint, so nothing to glass; the variant's text and border stay.
  const none = rule(sheet, '[data-background="none"]');
  expect(none).toEqual(
    expect.arrayContaining([
      "--box-fill-color:transparent",
      "--box-fill-image:none",
      "--box-tint-hover-color:transparent",
      "--box-tint-active-image:none",
      "--box-tint-active-backdrop:none",
      "--box-inline-tint-hover-color:transparent",
    ]),
  );
  expect(none.join(";")).not.toMatch(/blur|current/);
  // Responsive, like every look.
  expect(inBreakpoint(960, '[data-background-960="none"]{--box-fill-color:transparent')).toBe(true);
  // No opaque background value: floating pieces sit on the background color's see-through tint (its alphas mirrored by
  // opaque transparency, which is no background of its own).
  expect(sheet).not.toMatch(/data-background="opaque"|surface-color/);
  expect(sheet).toContain('@property --box-tint-hover-color{syntax:"*";inherits:false;initial-value:transparent}');
  expect(sheet).toContain('@property --box-fill-image{syntax:"*";inherits:false;initial-value:none}');
  expect(sheet.indexOf(":where([data-variant],")).toBeLessThan(sheet.indexOf('[data-background="none"]{'));
});

test("a box's background color: its background (tints and fill) in another color's profile, text and border in its own", () => {
  const BACKING = [
    "color-rgb",
    "on-color-rgb",
    "hover-color-rgb",
    "active-color-rgb",
    "background-color-rgb",
    "border-color-rgb",
    "highlight-color-rgb",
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
  ];
  const restTint = [
    "--backing-rest-color:color-mix(in srgb, transparent var(--backing-color-gradient-weight), var(--backing-transparent-color))",
    "--backing-rest-image:var(--backing-transparent-color-gradient, none)",
    "--backing-rest-backdrop:blur(var(--glass-blur))",
  ];
  // By default a box's background is in its own color, with no tint at rest; derived on the box (its alphas its
  // color's, so an alpha changed on one piece changes its background too).
  const widths = ["", "-640", "-960", "-1280"];
  const defaults = rule(
    sheet,
    `:where(${[...widths.map((width) => `[data-variant${width}]`), ...widths.map((width) => `[data-background-color${width}]`)].join(",")})`,
  );
  expect(defaults).toEqual(
    expect.arrayContaining([
      ...BACKING.map((source) => `--backing-${source}:var(--current-${source})`),
      "--backing-rest-color:transparent",
      "--backing-rest-image:none",
      "--backing-rest-backdrop:none",
      "--backing-transparent-color-rgb-alpha:var(--current-transparent-color-rgb-alpha)",
      "--backing-transparent-color:rgb(var(--backing-background-color-rgb) / var(--backing-transparent-color-rgb-alpha))",
      "--backing-transparent-hover-color:rgb(var(--backing-background-color-rgb) / var(--backing-transparent-hover-color-rgb-alpha))",
      "--backing-background-color:rgb(var(--backing-background-color-rgb) / var(--backing-color-rgb-alpha))",
    ]),
  );
  // A color given points the background at that color's sources, and tints it at rest with its transparent color.
  expect(rule(sheet, '[data-background-color="red"]')).toEqual([
    ...BACKING.map((source) => `--backing-${source}:var(--red-${source})`),
    ...restTint,
  ]);
  expect(rule(sheet, '[data-background-color="background"]')).toContain(
    "--backing-background-color-rgb:var(--background-background-color-rgb)",
  );
  expect(rule(sheet, '[data-background-color="index"]')).toContain("--backing-color-rgb:var(--index-color-rgb)");
  // Inherit: what the parent handed down (its color, or the text on its fill), passed on as it is.
  expect(rule(sheet, '[data-background-color="inherit"]')).toEqual([
    ...BACKING.map((source) => `--inherited-${source}:inherit`),
    ...BACKING.map((source) => `--backing-${source}:var(--inherited-${source})`),
    ...restTint,
  ]);
  // Responsive, like every look; after the defaults, at a color's weight.
  expect(inBreakpoint(960, '[data-background-color-960="blue"]{--backing-color-rgb:var(--blue-color-rgb);')).toBe(true);
  expect(sheet.indexOf(":where([data-variant],[data-variant-640]")).toBeLessThan(
    sheet.indexOf('[data-background-color="red"]{'),
  );
  // The variants are untouched: their text and border stay the box's color.
  expect(rule(sheet, '[data-variant="outlined"]')).toContain("--box-border-color:var(--current-border-color)");
  expect(rule(sheet, '[data-variant="outlined"]')).toContain("--box-text-color:var(--current-color)");
});

test("the line between sections: outlined in its border's look, filled in its fill's text color, none on the others", () => {
  expect(rule(sheet, '[data-variant="outlined"]')).toEqual(
    expect.arrayContaining([
      "--box-separator-thickness:var(--box-edge-thickness)",
      "--box-separator-color:var(--current-border-color)",
      "--box-separator-paint:var(--current-transparent-color-gradient, none)",
      "--box-separator-gradient-weight:var(--current-color-gradient-weight)",
    ]),
  );
  expect(rule(sheet, '[data-variant="filled"]')).toEqual(
    expect.arrayContaining([
      "--box-separator-thickness:var(--box-edge-thickness)",
      "--box-separator-color:var(--current-on-color)",
      "--box-separator-paint:none",
      "--box-separator-gradient-weight:0%",
    ]),
  );
  for (const variant of ["transparent", "inline"])
    expect(rule(sheet, `[data-variant="${variant}"]`)).toEqual(
      expect.arrayContaining(["--box-separator-thickness:0px", "--box-separator-color:transparent"]),
    );
  expect(sheet).toContain('@property --box-separator-thickness{syntax:"*";inherits:false;initial-value:0px}');
  expect(sheet).toContain('@property --box-separator-color{syntax:"*";inherits:false;initial-value:transparent}');
});

test("a box drawn without its outline: no border, no edge, no line between its sections, both edges off its size", () => {
  // Every variant but inline draws its edge as much as `--box-outline-drawn` says (1, or 0 without its outline).
  for (const variant of ["filled", "outlined", "transparent"])
    expect(rule(sheet, `[data-variant="${variant}"]`)).toEqual(
      expect.arrayContaining([
        "--box-edge-thickness:calc(var(--box-outline-drawn) * var(--line-thickness))",
        "--box-minimum-size:calc(var(--current-minimum-size) - 2 * (var(--line-thickness) - var(--box-edge-thickness)))",
        // Its text still fits inside its size less both edges, so a 16 box without its outline is 14 pixels tall.
        "--box-line-limit:calc(var(--current-minimum-size) - 2 * var(--line-thickness))",
      ]),
    );
  expect(rule(sheet, '[data-variant="outlined"]')).toEqual(
    expect.arrayContaining([
      "--box-border-thickness:var(--box-edge-thickness)",
      "--box-separator-thickness:var(--box-edge-thickness)",
    ]),
  );
  expect(rule(sheet, '[data-variant="filled"]')).toContain("--box-separator-thickness:var(--box-edge-thickness)");
  expect(rule(sheet, '[data-outline="index"]')).toEqual(["--box-outline-drawn:1"]);
  expect(rule(sheet, '[data-outline="none"]')).toEqual(["--box-outline-drawn:0"]);
  expect(inBreakpoint(960, '[data-outline-960="none"]{--box-outline-drawn:0}')).toBe(true);
  expect(sheet).toContain('@property --box-outline-drawn{syntax:"*";inherits:false;initial-value:1}');
});

test("direction, alignment, gap and padding are values of the box too", () => {
  expect(rule(sheet, '[data-direction="right-to-left"]')).toEqual([
    "--box-direction:row-reverse",
    "--box-leading-inline-start:0",
    "--box-leading-inline-end:1",
    "--box-leading-block-start:0",
    "--box-leading-block-end:0",
  ]);
  expect(rule(sheet, '[data-direction="bottom-to-top"]')).toEqual([
    "--box-direction:column-reverse",
    "--box-leading-inline-start:0",
    "--box-leading-inline-end:0",
    "--box-leading-block-start:0",
    "--box-leading-block-end:1",
  ]);
  // The side the direction leads from (where a prefix sits) goes with it, at every breakpoint, so sections part
  // from the content on the right side whatever the direction; left to right by default.
  expect(
    inBreakpoint(
      960,
      '[data-direction-960="top-to-bottom"]{--box-direction:column;--box-leading-inline-start:0;--box-leading-inline-end:0;--box-leading-block-start:1;--box-leading-block-end:0}',
    ),
  ).toBe(true);
  expect(sheet).toContain('@property --box-leading-inline-start{syntax:"*";inherits:false;initial-value:1}');
  for (const side of ["inline-end", "block-start", "block-end"])
    expect(sheet).toContain(`@property --box-leading-${side}{syntax:"*";inherits:false;initial-value:0}`);
  expect(rule(sheet, '[data-justify="end"]')).toEqual(["--box-justify:end"]);
  expect(rule(sheet, '[data-align="stretch"]')).toEqual(["--box-align:stretch"]);
  expect(rule(sheet, '[data-text-align="start"]')).toEqual(["--box-text-align:start"]);
  expect(rule(sheet, '[data-wrap="wrap"]')).toEqual(["--box-wrap:wrap"]);
  expect(sheet).toContain('@property --box-wrap{syntax:"*";inherits:false;initial-value:nowrap}');
  // A gap given is chosen: it wins over the space a box's sections keep between their elements.
  expect(rule(sheet, '[data-gap="24"]')).toEqual(["--box-gap:var(--scale-24)", "--box-gap-chosen:1"]);
  expect(sheet).toContain('@property --box-gap-chosen{syntax:"*";inherits:false;initial-value:0}');
  expect(rule(sheet, '[data-padding="128"]')).toEqual(["--box-padding:var(--scale-128)"]);
  // Each axis apart: a horizontal position sets the glow's x, a vertical one its y.
  expect(rule(sheet, '[data-glow-horizontal="left"]')).toEqual(["--glow-x:0"]);
  expect(rule(sheet, '[data-glow-vertical="bottom"]')).toEqual(["--glow-y:1"]);
  expect(rule(sheet, '[data-glow-vertical="center"]')).toEqual(["--glow-y:0.5"]);
  // Logical positions follow the reading direction.
  expect(rule(sheet, '[data-glow-horizontal="end"]')).toEqual([
    "--glow-x:calc(var(--glow-inline-origin) + var(--glow-inline-direction) * 1)",
  ]);
  // Without a position on an axis, the default one there (the center of the end).
  expect(rule(sheet, "[data-glow]:not([data-glow-horizontal])")).toEqual(["--glow-x:0.5"]);
  expect(rule(sheet, "[data-glow]:not([data-glow-vertical])")).toEqual(["--glow-y:1"]);
  expect(inBreakpoint(960, '[data-glow-horizontal-960="start"]{--glow-x:calc(')).toBe(true);
  const quarter = interfaceStyleSheet(defineInterface({ positions: { horizontal: { "a-quarter": { x: 0.25 } } } }));
  expect(rule(quarter, '[data-glow-horizontal="a-quarter"]')).toEqual(["--glow-x:0.25"]);
  expect(sheet).not.toContain("data-glow-position");
  // An indicator takes every position the same way, on each axis apart.
  expect(rule(sheet, '[data-indicator-horizontal="right"]')).toEqual(["--indicator-x:1"]);
  expect(rule(sheet, '[data-indicator-horizontal="end"]')).toEqual([
    "--indicator-x:calc(var(--indicator-inline-origin) + var(--indicator-inline-direction) * 1)",
  ]);
  expect(rule(sheet, '[data-indicator-vertical="center"]')).toEqual(["--indicator-y:0.5"]);
  expect(inBreakpoint(960, '[data-indicator-vertical-960="start"]{--indicator-y:0}')).toBe(true);
  expect(rule(quarter, '[data-indicator-horizontal="a-quarter"]')).toEqual(["--indicator-x:0.25"]);
  expect(inBreakpoint(640, '[data-gap-640="8"]{--box-gap:var(--scale-8);--box-gap-chosen:1}')).toBe(true);
});

test("a box's values stay on it: registered without inheritance, starting plain and centered", () => {
  expect(sheet).toContain('@property --box-background{syntax:"*";inherits:false;initial-value:transparent}');
  expect(sheet).toContain('@property --box-text-color{syntax:"*";inherits:false;initial-value:currentcolor}');
  expect(sheet).toContain('@property --box-justify{syntax:"*";inherits:false;initial-value:center}');
  expect(sheet).toContain('@property --box-text-align{syntax:"*";inherits:false;initial-value:center}');
  expect(sheet).toContain('@property --box-border-thickness{syntax:"*";inherits:false;initial-value:0px}');
  expect(sheet).toContain('@property --box-text-fill{syntax:"*";inherits:false;initial-value:currentcolor}');
  expect(sheet).toContain('@property --box-ring-display{syntax:"*";inherits:false;initial-value:none}');
  expect(sheet).toContain('@property --box-edge-thickness{syntax:"*";inherits:false;initial-value:0px}');
  // Without a minimum size, a line of text is as tall as it likes.
  expect(sheet).toContain('@property --box-line-limit{syntax:"*";inherits:false;initial-value:10000px}');
  expect(sheet).not.toContain("--box-focus-color");
  expect(sheet).not.toContain("--glow-angle");
  expect(sheet.indexOf("@property")).toBe(0);
});

const SOURCES = [
  "color-rgb",
  "on-color-rgb",
  "hover-color-rgb",
  "active-color-rgb",
  "background-color-rgb",
  "border-color-rgb",
  "highlight-color-rgb",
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
];

test("color inherit follows the parent: its current color, or the text on its fill when it is filled", () => {
  // Every colored scope hands its current color down for an inheriting child, at no weight, so a filled box's wins.
  const colored = [":root", "[data-color]", "[data-color-640]", "[data-color-960]", "[data-color-1280]"];
  const handing = rule(sheet, `:where(${[...colored, ...SCOPE.slice(6).split(",")].join(",")})`);
  expect(handing).toEqual(SOURCES.map((source) => `--inherited-${source}:var(--current-${source})`));
  // A filled box hands down the text on its fill: flat, with its fill as the text on it.
  expect(rule(sheet, ':where([data-variant="filled"])')).toEqual([
    "--inherited-color-rgb:var(--current-on-color-rgb)",
    "--inherited-on-color-rgb:var(--backing-background-color-rgb)",
    "--inherited-hover-color-rgb:var(--current-on-color-rgb)",
    "--inherited-active-color-rgb:var(--current-on-color-rgb)",
    "--inherited-background-color-rgb:var(--current-on-color-rgb)",
    "--inherited-border-color-rgb:var(--current-on-color-rgb)",
    "--inherited-highlight-color-rgb:var(--current-on-color-rgb)",
    "--inherited-color-gradient:initial",
    "--inherited-transparent-color-gradient:initial",
    "--inherited-transparent-hover-color-gradient:initial",
    "--inherited-transparent-active-color-gradient:initial",
    "--inherited-opaque-transparent-color-gradient:initial",
    "--inherited-opaque-transparent-hover-color-gradient:initial",
    "--inherited-opaque-transparent-active-color-gradient:initial",
    "--inherited-color-gradient-weight:0%",
    "--inherited-color-gradient-display:none",
    "--inherited-text-fill:currentcolor",
    "--inherited-text-clip:border-box",
    "--inherited-icon-paint:currentcolor",
  ]);
  // The other variants hand down their color again, so one set at a breakpoint replaces a filled one.
  expect(rule(sheet, ':where([data-variant="outlined"])')).toEqual(handing);
  expect(
    inBreakpoint(960, ':where([data-variant-960="filled"]){--inherited-color-rgb:var(--current-on-color-rgb);'),
  ).toBe(true);
  expect(sheet.indexOf(`:where(${colored.join(",")}`)).toBeLessThan(sheet.indexOf(':where([data-variant="filled"])'));
  // An inheriting box wears what its parent handed down and passes it on as it is (never from itself, which would
  // loop), at every breakpoint.
  expect(rule(sheet, '[data-color="inherit"]')).toEqual([
    ...SOURCES.map((source) => `--current-${source}:var(--inherited-${source})`),
    ...SOURCES.map((source) => `--inherited-${source}:inherit`),
  ]);
  expect(inBreakpoint(640, '[data-color-640="inherit"]{--current-color-rgb:var(--inherited-color-rgb);')).toBe(true);
});

test("inside a filled box, index (every piece's color by default) is the text on its fill, up to a floating piece", () => {
  const inheriting = [
    ...SOURCES.map((source) => `--current-${source}:var(--inherited-${source})`),
    ...SOURCES.map((source) => `--inherited-${source}:inherit`),
  ].join(";");
  // Its descendants only (not the filled box itself), at the weight of a color, after the colors, so a color set at
  // a breakpoint still wins; a list, a tip or a dialog floating out of it (in the top layer) keeps index.
  const scoped = `@scope (:where([data-variant="filled"])) to (:where([popover],dialog)){:where(:scope) :is([data-color="index"]){${inheriting}}}`;
  expect(sheet).toContain(scoped);
  expect(sheet.indexOf(scoped)).toBeGreaterThan(sheet.indexOf('[data-color="inherit"]{'));
  // Filled at a breakpoint: its index children (at any width up to it) at that breakpoint.
  expect(
    inBreakpoint(
      960,
      `@scope (:where([data-variant-960="filled"])) to (:where([popover],dialog)){:where(:scope) :is([data-color="index"],[data-color-960="index"]){${inheriting}}}`,
    ),
  ).toBe(true);
  // Inside a box that hands its color down whatever its variant (`data-index-inherits`: a dialog's panel), index is
  // its color, as `inherit` is, up to a floating piece, at every breakpoint.
  const handing = `@scope (:where([data-index-inherits])) to (:where([popover],dialog)){:where(:scope) :is([data-color="index"]){${inheriting}}}`;
  expect(sheet).toContain(handing);
  expect(sheet.indexOf(handing)).toBeGreaterThan(sheet.indexOf('[data-color="inherit"]{'));
  expect(
    inBreakpoint(
      960,
      `@scope (:where([data-index-inherits])) to (:where([popover],dialog)){:where(:scope) :is([data-color="index"],[data-color-960="index"]){${inheriting}}}`,
    ),
  ).toBe(true);
});

test("each corner style shows its version of every icon", () => {
  expect(rule(sheet, '[data-style-corner="square"]')).toEqual(
    expect.arrayContaining(["--icon-corner-square:inline", "--icon-corner-rounded:none", "--icon-corner-circle:none"]),
  );
  expect(rule(sheet, '[data-style-corner="rounded"]')).toEqual(
    expect.arrayContaining(["--icon-corner-square:none", "--icon-corner-rounded:inline", "--icon-corner-circle:none"]),
  );
  expect(rule(sheet, '[data-style-corner="circle"]')).toEqual(
    expect.arrayContaining(["--icon-corner-square:none", "--icon-corner-rounded:none", "--icon-corner-circle:inline"]),
  );
});

test("a brand's own corner style shows the rounded icons", () => {
  const custom = interfaceStyleSheet(defineInterface({ cornerStyles: { soft: "8px" } }));
  expect(rule(custom, '[data-style-corner="soft"]')).toEqual(
    expect.arrayContaining(["--icon-corner-square:none", "--icon-corner-rounded:inline", "--icon-corner-circle:none"]),
  );
});

test("a box says whether it is filled (`--box-on-fill`), at every breakpoint, so what it draws stays legible on its fill", () => {
  expect(sheet).toContain('@property --box-on-fill{syntax:"*";inherits:false;initial-value:0}');
  expect(rule(sheet, '[data-variant="filled"]')).toContain("--box-on-fill:1");
  for (const variant of ["outlined", "transparent", "inline"])
    expect(rule(sheet, `[data-variant="${variant}"]`)).toContain("--box-on-fill:0");
  expect(inBreakpoint(960, '[data-variant-960="filled"]{')).toBe(true);
});

test("a color's highlight (a mark's tint) is its background's, unless it names another: index mirrors the brand", () => {
  const scope = rule(sheet, SCOPE);
  expect(scope).toContain("--red-highlight-color-rgb:var(--red-background-color-rgb)");
  expect(scope).toContain("--index-highlight-color-rgb:var(--brand-color-rgb)");
  // A reference without its own takes the one of the color it points to.
  expect(scope).toContain("--error-highlight-color-rgb:var(--red-highlight-color-rgb)");
  expect(scope).toContain(
    "--red-highlight-color:rgb(var(--red-highlight-color-rgb) / var(--red-transparent-color-rgb-alpha))",
  );
});

test("icons take a gradient color's paint like its text: its gradient where the text has it, flat elsewhere", () => {
  // A gradient color paints its icons with its gradient (an SVG paint server the interface draws, the flat color
  // where it is missing); a flat color, and every reference without a gradient of its own, its current color.
  expect(rule(sheet, SCOPE)).toEqual(
    expect.arrayContaining([
      "--rainbow-icon-paint:url(#interface-gradient-rainbow) currentcolor",
      "--red-icon-paint:currentcolor",
      "--brand-icon-paint:var(--foreground-icon-paint)",
    ]),
  );
  expect(rule(sheet, ':root,[data-style-color="white"]')).toContain("--foreground-icon-paint:var(--black-icon-paint)");
  // Text painted with the color's gradient (outlined, transparent, inline) has icons painted with it; on a fill, flat.
  for (const variant of ["outlined", "transparent", "inline"])
    expect(rule(sheet, `[data-variant="${variant}"]`)).toContain("--box-icon-paint:var(--current-icon-paint)");
  expect(rule(sheet, '[data-variant="filled"]')).toContain("--box-icon-paint:currentcolor");
  expect(sheet).toContain('@property --box-icon-paint{syntax:"*";inherits:false;initial-value:currentcolor}');
});

test("a piece's free values per breakpoint (a grid's tracks): the breakpoint's value replaces the base from its width", () => {
  // The base is the piece's own (`--grid-columns: var(--grid-columns-base)` in its style); each breakpoint's wins from
  // its width, only on the element marked with it.
  expect(inBreakpoint(640, "[data-grid-columns-640]{--grid-columns:var(--grid-columns-640)}")).toBe(true);
  expect(inBreakpoint(1280, "[data-image-ratio-1280]{--image-ratio:var(--image-ratio-1280)}")).toBe(true);
  expect(sheet).not.toContain("[data-grid-columns]{");
});

test("opaque transparency mirrors only the see-through alphas of a box's background: 15% becomes 85%, hovered and pressed too", () => {
  // From the box's own alphas, so a brand's (or a piece's) alpha configuration still drives it. Only its background's
  // see-through tints, at rest, hovered and pressed, flat or a gradient color's (the rainbow's too); never its text, its
  // border, its fill or anything else, and the boxes inside it derive their own again.
  const mirrored = (state: string) =>
    `--backing-transparent-${state}color:rgb(var(--backing-background-color-rgb) / calc(100% - var(--backing-transparent-${state}color-rgb-alpha)))`;
  expect(rule(sheet, "[data-opaque-transparency]")).toEqual([
    mirrored(""),
    mirrored("hover-"),
    mirrored("active-"),
    "--backing-transparent-color-gradient:var(--backing-opaque-transparent-color-gradient)",
    "--backing-transparent-hover-color-gradient:var(--backing-opaque-transparent-hover-color-gradient)",
    "--backing-transparent-active-color-gradient:var(--backing-opaque-transparent-active-color-gradient)",
  ]);
  // Its alphas themselves stay, so nothing else derived from them (a border, a highlight) turns.
  expect(rule(sheet, "[data-opaque-transparency]").join(";")).not.toMatch(/rgb-alpha:|border|highlight|--current-/);
  // A gradient color has its see-through gradients mirrored too, each from its own alpha.
  const scope = rule(sheet, SCOPE);
  const hues = ["red", "yellow", "green", "cyan", "blue", "magenta"];
  for (const state of ["", "hover-", "active-"])
    expect(scope).toContain(
      `--rainbow-opaque-transparent-${state}color-gradient:linear-gradient(var(--rainbow-gradient-angle), ${hues
        .map((hue) => `rgb(var(--${hue}-color-rgb) / calc(100% - var(--rainbow-transparent-${state}color-rgb-alpha)))`)
        .join(", ")})`,
    );
  // A box's background takes them from its color, a reference from the color it points to.
  expect(rule(sheet, '[data-background-color="rainbow"]')).toContain(
    "--backing-opaque-transparent-hover-color-gradient:var(--rainbow-opaque-transparent-hover-color-gradient)",
  );
  expect(scope).toContain(
    "--brand-opaque-transparent-color-gradient:var(--foreground-opaque-transparent-color-gradient)",
  );
  // After the background's defaults (which are at no weight) and after every background color given (at any
  // breakpoint, at its weight), which points the gradients at its color's own: last, so it wins over them.
  expect(sheet.indexOf("[data-opaque-transparency]{")).toBeGreaterThan(
    sheet.indexOf(":where([data-variant],[data-variant-640]"),
  );
  expect(sheet.indexOf("[data-opaque-transparency]{")).toBeGreaterThan(
    sheet.lastIndexOf('[data-background-color-1280="rainbow"]{'),
  );
});
