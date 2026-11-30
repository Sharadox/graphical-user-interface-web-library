import { expect, test } from "vitest";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";

test("a floating panel's background is the background color's see-through tint, a filled one its own fill", () => {
  expect(floatingBackgroundColor({})).toBe("background");
  expect(floatingBackgroundColor({ variant: "outlined", color: "red" })).toBe("background");
  expect(floatingBackgroundColor({ variant: "transparent" })).toBe("background");
  expect(floatingBackgroundColor({ variant: "filled", color: "red" })).toBeUndefined();
  // Per breakpoint: a width where it is filled keeps its own color's fill (the color it has at that width).
  expect(
    floatingBackgroundColor({ variant: { base: "outlined", 960: "filled" }, color: { base: "red", 640: "blue" } }),
  ).toEqual({ base: "background", 960: "blue" });
  expect(floatingBackgroundColor({ variant: { base: "filled", 640: "outlined" } })).toEqual({
    base: "index",
    640: "background",
  });
  expect(floatingBackgroundColor({ variant: { base: "filled", 960: "transparent" }, color: "green" })).toEqual({
    base: "green",
    960: "background",
  });
  // Its color changing where it is filled changes the fill; where it is not, nothing.
  expect(floatingBackgroundColor({ variant: { 960: "filled" }, color: { 640: "blue", 1280: "red" } })).toEqual({
    base: "background",
    960: "blue",
    1280: "red",
  });
  // Filled at every width: its own fill, whatever its color.
  expect(floatingBackgroundColor({ variant: { base: "filled", 960: "filled" }, color: "red" })).toBeUndefined();
});

test("a background color passed tints an outlined or transparent panel; a filled one ignores it, filled in its own color", () => {
  expect(floatingBackgroundColor({ variant: "outlined", backgroundColor: "red" })).toBe("red");
  expect(floatingBackgroundColor({ backgroundColor: { base: "red", 960: "blue" } })).toEqual({
    base: "red",
    960: "blue",
  });
  // Filled, never the background color passed (a filled dialog given `backgroundColor="background"` stays its color).
  expect(floatingBackgroundColor({ variant: "filled", color: "red", backgroundColor: "background" })).toBeUndefined();
  expect(floatingBackgroundColor({ variant: "filled", backgroundColor: { base: "red", 640: "blue" } })).toBeUndefined();
  // Per breakpoint: the color passed where it isn't filled, its own color where it is.
  expect(
    floatingBackgroundColor({
      variant: { base: "transparent", 960: "filled" },
      color: "red",
      backgroundColor: { base: "green", 640: "inherit" },
    }),
  ).toEqual({ base: "green", 640: "inherit", 960: "red" });
  expect(
    floatingBackgroundColor({ variant: { base: "filled", 960: "outlined" }, backgroundColor: "background" }),
  ).toEqual({ base: "index", 960: "background" });
  // A background color given only from a breakpoint: the background's tint below it.
  expect(floatingBackgroundColor({ backgroundColor: { 960: "red" } })).toEqual({ base: "background", 960: "red" });
  expect(floatingBackgroundColor({ variant: "transparent", backgroundColor: { base: "red", 960: "red" } })).toBe("red");
});

test("a floating panel takes its main piece's variant", () => {
  expect(floatingVariant({ variant: "filled" })).toBe("filled");
  expect(floatingVariant({ variant: "outlined" })).toBe("outlined");
  expect(floatingVariant({ variant: "transparent" })).toBe("transparent");
  expect(floatingVariant({})).toBeUndefined();
});

test("a piece without a box (inline, or transparent with no background) opens an outlined panel", () => {
  expect(floatingVariant({ variant: "inline" })).toBe("outlined");
  expect(floatingVariant({ variant: "transparent", background: "none" })).toBe("outlined");
  // A background of its own keeps the variant; so does a filled or outlined one without any.
  expect(floatingVariant({ variant: "transparent", background: "opaque" })).toBe("transparent");
  expect(floatingVariant({ variant: "outlined", background: "none" })).toBe("outlined");
});

test("per breakpoint, each width's variant on its own", () => {
  expect(floatingVariant({ variant: { base: "inline", 960: "filled" } })).toEqual({ base: "outlined", 960: "filled" });
  expect(floatingVariant({ variant: { base: "transparent", 640: "inline" }, background: "none" })).toEqual({
    base: "outlined",
    640: "outlined",
  });
});
