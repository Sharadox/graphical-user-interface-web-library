import { expect, test } from "vitest";
import { CHART_PALETTE, chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";

test("the palette's fixed order", () => {
  expect(CHART_PALETTE).toEqual(["index", "blue", "green", "yellow", "red", "magenta", "cyan"]);
});

test("series take their own color, else the palette from the piece's color on, cycling", () => {
  expect(chartColors("index", [undefined, undefined, "brand"])).toEqual(["index", "blue", "brand"]);
  expect(chartColors("red", Array(8).fill(undefined))).toEqual([
    "red",
    "index",
    "blue",
    "green",
    "yellow",
    "magenta",
    "cyan",
    "red",
  ]);
  // A brand's own color leads, then the whole palette.
  expect(chartColors("brand", Array(3).fill(undefined))).toEqual(["brand", "index", "blue"]);
  // A color per breakpoint starts from index.
  expect(chartColors({ base: "red", 960: "blue" }, [undefined])).toEqual(["index"]);
  expect(chartColors(undefined, [undefined, undefined])).toEqual(["index", "blue"]);
});

test("on the piece's fill, the first series is the text on it, then the palette without the fill's color or index", () => {
  expect(chartColors("red", Array(7).fill(undefined), { filled: true })).toEqual([
    "inherit",
    "blue",
    "green",
    "yellow",
    "magenta",
    "cyan",
    "inherit",
  ]);
  expect(chartColors("index", [undefined, "red", undefined], { filled: true })).toEqual(["inherit", "red", "green"]);
});
