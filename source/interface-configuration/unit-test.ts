import { expect, test } from "vitest";
import {
  DEFAULT_INTERFACE,
  defineInterface,
  isReference,
} from "@sharadox/graphical-user-interface-web-library/interface-configuration";

test("the defaults hold the owner's colors, styles, scale and breakpoints", () => {
  expect(Object.keys(DEFAULT_INTERFACE.colorStyles)).toEqual(["white", "black"]);
  expect(DEFAULT_INTERFACE.defaultColorStyle).toBe("inherit");
  expect(DEFAULT_INTERFACE.inheritColorStyles).toEqual({ light: "white", dark: "black" });
  expect(DEFAULT_INTERFACE.colors.black).toEqual({ rgb: { white: "0 0 0", black: "0 0 0" }, on: "white" });
  expect(DEFAULT_INTERFACE.colors.white).toEqual({ rgb: { white: "255 255 255", black: "255 255 255" }, on: "black" });
  expect(DEFAULT_INTERFACE.colors.cyan).toMatchObject({ rgb: { black: "0 255 255" } });
  expect(DEFAULT_INTERFACE.colors.magenta).toMatchObject({ rgb: { black: "255 0 255" } });
  // Middleground is a color like any other.
  expect(DEFAULT_INTERFACE.colors.middleground).toEqual({ rgb: { white: "94 94 94", black: "161 161 161" } });
  // Index, every component's color: middleground text that turns foreground, on foreground's fill and border; its
  // highlight (a mark's tint) mirrors the brand.
  expect(DEFAULT_INTERFACE.colors.index).toEqual({
    of: "middleground",
    on: "background",
    hover: "foreground",
    background: "foreground",
    border: "foreground",
    highlight: "brand",
  });
  // The rainbow paints with the six hues; its flat color (icons, focus rings, dashed borders) is foreground's.
  expect(DEFAULT_INTERFACE.colors.rainbow).toEqual({
    of: "foreground",
    on: "foreground",
    gradient: ["red", "yellow", "green", "cyan", "blue", "magenta"],
  });
  expect(DEFAULT_INTERFACE.colors.foreground).toEqual({ of: { white: "black", black: "white" }, on: "background" });
  expect(DEFAULT_INTERFACE.colors.background).toEqual({ of: { white: "white", black: "black" } });
  expect(DEFAULT_INTERFACE.colors.brand).toEqual({ of: "foreground", on: "background" });
  expect(DEFAULT_INTERFACE.colors.information).toEqual({ of: "blue" });
  expect(DEFAULT_INTERFACE.colors.success).toEqual({ of: "green" });
  expect(DEFAULT_INTERFACE.colors.warn).toEqual({ of: "yellow" });
  expect(DEFAULT_INTERFACE.colors.error).toEqual({ of: "red" });
  // The keyboard focus ring is magenta: a color like any other, so a brand points it at another.
  expect(DEFAULT_INTERFACE.colors.focus).toEqual({ of: "magenta" });
  expect(DEFAULT_INTERFACE.cornerStyles).toEqual({ square: "0px", rounded: "4px", circle: "24px" });
  expect(DEFAULT_INTERFACE.defaultCornerStyle).toBe("rounded");
  expect(DEFAULT_INTERFACE.lineStyles).toEqual({ line: "solid", dotted: "dotted", dashed: "dashed" });
  expect(DEFAULT_INTERFACE.defaultLineStyle).toBe("line");
  expect(DEFAULT_INTERFACE.scale).toEqual([0, 4, 8, 10, 12, 14, 16, 24, 32, 64, 128]);
  expect(DEFAULT_INTERFACE.breakpoints).toEqual([640, 960, 1280]);
  // Sizes are named by their height in pixels: 16, 24, 32 (the default) and 48, each with its font and icons' size.
  expect(DEFAULT_INTERFACE.defaultSize).toBe(32);
  expect(Object.keys(DEFAULT_INTERFACE.sizes)).toEqual(["16", "24", "32", "48"]);
  expect(DEFAULT_INTERFACE.sizes[16]).toMatchObject({
    "minimum-size": "var(--scale-16)",
    "font-size": "var(--scale-10)",
    "section-padding": "var(--scale-8)",
  });
  expect(DEFAULT_INTERFACE.sizes[24]).toMatchObject({
    "minimum-size": "var(--scale-24)",
    "font-size": "var(--scale-12)",
    "section-padding": "var(--scale-8)",
  });
  expect(DEFAULT_INTERFACE.sizes[32]).toMatchObject({
    "minimum-size": "var(--scale-32)",
    "font-size": "var(--scale-14)",
    "section-padding": "var(--scale-8)",
  });
  expect(DEFAULT_INTERFACE.sizes[48]).toMatchObject({
    "minimum-size": "48px",
    "font-size": "var(--scale-16)",
    "section-padding": "var(--scale-8)",
  });
  expect(DEFAULT_INTERFACE.values).toMatchObject({
    "color-rgb-alpha": "100%",
    "transparent-color-rgb-alpha": "15%",
    "transparent-hover-color-rgb-alpha": "var(--transparent-color-rgb-alpha)",
    "transparent-active-color-rgb-alpha": "var(--transparent-hover-color-rgb-alpha)",
    "disabled-opacity": "50%",
    "line-thickness": "1px",
    "quick-duration": "0.1s",
    duration: "0.25s",
    "wrapper-width": "1280px",
    "wrapper-padding": "var(--scale-16)",
    "wrapper-block-padding": "var(--scale-32)",
    "gradient-angle": "90deg",
    "glow-range": "var(--scale-128)",
    "glow-overflow": "var(--scale-8)",
    "glow-size": "max(var(--scale-64), calc(60cqw + 60cqh))",
    "glow-opacity": "50%",
    // Outside the box, 1px from its edge, twice as thick as a line.
    "focus-offset": "4px",
    "focus-thickness": "calc(2 * var(--line-thickness))",
    // Leaving mirrors coming: the coming curve turned around, so a piece goes out exactly as it came in, backwards.
    "leaving-easing": "cubic-bezier(0.64, 0, 0.78, 0)",
    // Between the elements inside a section (an icon and its words); in running text, closer.
    "element-gap": "var(--scale-8)",
    "inline-element-gap": "var(--scale-4)",
  });
  expect(DEFAULT_INTERFACE.values).not.toHaveProperty("glow-start-angle");
  // Code's font and its tokens' colors, each from the palette (so each color style has its own).
  expect(DEFAULT_INTERFACE.values).toMatchObject({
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
  });
  // Positions along each axis apart, so any horizontal one goes with any vertical one: logical (start and end follow
  // the reading direction) and physical, from 0 to 1 of each side.
  expect(DEFAULT_INTERFACE.positions).toEqual({
    horizontal: { start: { inline: 0 }, center: { x: 0.5 }, end: { inline: 1 }, left: { x: 0 }, right: { x: 1 } },
    vertical: { start: 0, center: 0.5, end: 1, top: 0, bottom: 1 },
  });
  // A glow rests in the middle of the end (the bottom), named logically.
  expect(DEFAULT_INTERFACE.defaultGlowPosition).toEqual({ horizontal: "center", vertical: "end" });
  // The scrollbars' thumbs are brand, transparent and active (its pressed tint), by the owner's choice.
  expect(DEFAULT_INTERFACE.defaultScrollbar).toEqual({ color: "brand", variant: "transparent", state: "active" });
});

test("a brand changes the scrollbars' look one part at a time", () => {
  expect(defineInterface({ defaultScrollbar: { variant: "filled" } }).defaultScrollbar).toEqual({
    color: "brand",
    variant: "filled",
    state: "active",
  });
  expect(() => defineInterface({ defaultScrollbar: { color: "silver" } })).toThrow('no scrollbar color "silver"');
  expect(() => defineInterface({ defaultScrollbar: { variant: "inline" as never } })).toThrow(
    'no scrollbar variant "inline"',
  );
  expect(() => defineInterface({ defaultScrollbar: { state: "asleep" as never } })).toThrow(
    'no scrollbar state "asleep"',
  );
});

test("tells references from constant colors", () => {
  expect(isReference({ of: "blue" })).toBe(true);
  expect(isReference({ rgb: { white: "0 0 0" } })).toBe(false);
});

test("a brand overrides and adds to the defaults, one level deep, without changing them", () => {
  const brand = defineInterface({
    colors: { gold: { rgb: { white: "180 140 60", black: "212 175 90" } }, brand: { of: "gold" } },
    defaultCornerStyle: "circle",
    inheritColorStyles: { light: "black" },
    values: { "transparent-color-rgb-alpha": "20%" },
    sizes: { 16: { "minimum-size": "20px" } },
    positions: { horizontal: { "a-quarter": { inline: 0.25 } }, vertical: { "a-third": 0.33 } },
  });
  expect(brand.positions.horizontal["a-quarter"]).toEqual({ inline: 0.25 });
  expect(brand.positions.horizontal.end).toEqual({ inline: 1 });
  expect(brand.positions.vertical["a-third"]).toBe(0.33);
  expect(brand.positions.vertical.top).toBe(0);
  expect(brand.colors.gold).toEqual({ rgb: { white: "180 140 60", black: "212 175 90" } });
  expect(brand.colors.brand).toEqual({ of: "gold" });
  expect(brand.colors.red).toEqual(DEFAULT_INTERFACE.colors.red);
  expect(brand.defaultCornerStyle).toBe("circle");
  expect(brand.inheritColorStyles).toEqual({ light: "black", dark: "black" });
  expect(brand.values["transparent-color-rgb-alpha"]).toBe("20%");
  expect(brand.values["disabled-opacity"]).toBe("50%");
  expect(brand.sizes[16]).toMatchObject({ "minimum-size": "20px", "font-size": "var(--scale-10)" });
  expect(DEFAULT_INTERFACE.colors.brand).toEqual({ of: "foreground", on: "background" });
  expect(defineInterface()).toEqual(DEFAULT_INTERFACE);
});

test("refuses a configuration that points nowhere", () => {
  expect(() => defineInterface({ colors: { brand: { of: "gold" } } })).toThrow('color "brand" refers to "gold"');
  expect(() => defineInterface({ colors: { brand: { of: { white: "black" } } } })).toThrow(
    'color "brand" has no color for the "black" style',
  );
  expect(() => defineInterface({ colors: { gold: { rgb: { white: "1 2 3" } } } })).toThrow(
    'color "gold" has no rgb for the "black" style',
  );
  expect(() =>
    defineInterface({ colors: { gold: { rgb: { white: "1 2 3", black: "1 2 3" }, on: "silver" } } }),
  ).toThrow('color "gold" refers to "silver"');
  expect(() => defineInterface({ colors: { a: { of: "b" }, b: { of: "a" } } })).toThrow('color "a" refers to itself');
  expect(() => defineInterface({ defaultColorStyle: "grey" })).toThrow('no color style "grey"');
  expect(() => defineInterface({ colorStyles: { inherit: { scheme: "light" } } })).toThrow(
    '"inherit" is not a color style',
  );
  // `inherit` is the color that follows the parent, never one of the interface's own.
  expect(() => defineInterface({ colors: { inherit: { of: "white" } } })).toThrow('"inherit" is not a color');
  expect(() => defineInterface({ inheritColorStyles: { dark: "grey" } })).toThrow('no color style "grey"');
  expect(() => defineInterface({ defaultCornerStyle: "oval" })).toThrow('no corner style "oval"');
  expect(() => defineInterface({ defaultLineStyle: "wavy" })).toThrow('no line style "wavy"');
  expect(() => defineInterface({ defaultSize: 40 })).toThrow('no size "40"');
  expect(() => defineInterface({ colors: { gold: { of: "white", gradient: ["white", "silver"] } } })).toThrow(
    'color "gold" refers to "silver"',
  );
  expect(() => defineInterface({ colors: { gold: { of: "white", active: "silver" } } })).toThrow(
    'color "gold" refers to "silver"',
  );
  expect(() => defineInterface({ colors: { gold: { of: "white", border: "silver" } } })).toThrow(
    'color "gold" refers to "silver"',
  );
  expect(() => defineInterface({ defaultGlowPosition: { horizontal: "nowhere", vertical: "end" } })).toThrow(
    'no horizontal position "nowhere"',
  );
  expect(() => defineInterface({ defaultGlowPosition: { horizontal: "start", vertical: "nowhere" } })).toThrow(
    'no vertical position "nowhere"',
  );
  expect(() => defineInterface({ colors: { "Gold Leaf": { of: "white" } } })).toThrow(
    '"Gold Leaf" is not a kebab-case name',
  );
});
