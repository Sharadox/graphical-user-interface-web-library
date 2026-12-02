import { expect, test } from "vitest";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

/** The declarations of every rule (outside media queries too) whose selector list is exactly `selector`. */
const declarations = (sheet: string, selector: string) =>
  [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors!.trim() === selector)
    .flatMap(([, , body]) => body!.split(";").map((declaration) => declaration.trim()))
    .filter(Boolean);

const LINE =
  "outline: var(--box-border-thickness) var(--line-style) color-mix(in srgb, transparent calc(var(--box-border-gradient-weight) * var(--line-solid)), var(--box-border-color))";

// Every box in the library that scrolls inside its own line: its scrollbars are cut by its corners and its line is
// whole over them.
test.each([
  ["dialog", ".panel"],
  ["drawer", ".panel"],
  ["menu", ".panel"],
  ["listbox", ".list"],
  ["notification-bell", ".panel"],
  ["table", ".whole"],
  ["popover", ".panel"],
  ["date-picker", ".panel"],
])(
  "%s's %s scrolls inside its own line: its line drawn over its scrollbars, its corners clipping them",
  (piece, selector) => {
    expect(declarations(compiledStyle(piece), selector)).toEqual(
      expect.arrayContaining([
        // The browser draws a box's scrollbars over its border and past its corners: the line is an outline in the
        // border's place (painted above the scrollbars), the border see-through, and the box clips itself to its shape.
        "border-color: transparent",
        LINE,
        "outline-offset: calc(-1 * var(--box-border-thickness))",
        "clip-path: border-box",
      ]),
    );
  },
);

// Focused itself, the popover's panel keeps its line drawn over its scrollbars (no ring of its own).
test("the popover's panel, focused, keeps its line over its scrollbars", () => {
  expect(declarations(compiledStyle("popover"), ".panel:focus")).toEqual(
    expect.arrayContaining([LINE, "outline-offset: calc(-1 * var(--box-border-thickness))"]),
  );
});

// One whose line runs only along some edges (the phone menu under the bar's row, a side bar): its corners clip its
// scrollbars, its own lines stay as they are.
test("the phone menu and the side bar clip their scrollbars at their corners, their lines as they are", () => {
  const sheet = compiledStyle("navigation");
  expect(declarations(sheet, ".menu")).toContain("clip-path: border-box");
  expect(declarations(sheet, ".menu").join()).not.toMatch(/outline/);
  expect(sheet).toMatch(/\.bar\[data-collapse="960"\]\[data-edge=side\] \{[^}]*clip-path: border-box;/);
});

// A box whose content scrolls inside it clips it, and its scrollbars, at its corners (inside its line).
test.each([
  ["scroll-area", ":where(.area)"],
  ["code", ":where(.figure)"],
  ["side-menu", ".menu"],
])("%s's %s clips what scrolls inside it at its corners", (piece, selector) => {
  expect(declarations(compiledStyle(piece), selector)).toContain("overflow: clip");
});

// The cut-off corners take no clicks either: browsers hit-test a box by its clip, so the clip is the box's own rounded
// shape (its border box with its corners, never a rectangle that ignores them) and the clipping is right at its edge
// (no margin past it). A click outside the curve reaches what is behind, never a scrollbar's track, thumb or button.
// Checked in Chromium on every pixel of the corners (see the scrolling box's browser check).
test.each([
  ["dialog", ".panel"],
  ["drawer", ".panel"],
  ["menu", ".panel"],
  ["listbox", ".list"],
  ["notification-bell", ".panel"],
  ["table", ".whole"],
  ["popover", ".panel"],
  ["date-picker", ".panel"],
  ["navigation", ".menu"],
  ["scroll-area", ":where(.area)"],
  ["code", ":where(.figure)"],
  ["side-menu", ".menu"],
])("%s's %s clips its scrollbars by its rounded shape, so its cut-off corners take no clicks", (piece, selector) => {
  const own = declarations(compiledStyle(piece), selector);
  expect(own.some((declaration) => declaration === "clip-path: border-box" || declaration === "overflow: clip")).toBe(
    true,
  );
  expect(own.filter((declaration) => /^(clip-path|overflow-clip-margin):/.test(declaration))).toEqual(
    own.includes("clip-path: border-box") ? ["clip-path: border-box"] : [],
  );
});
