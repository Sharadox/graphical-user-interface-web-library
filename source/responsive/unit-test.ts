import { expect, test } from "vitest";
import {
  responsiveAttributes,
  responsiveMap,
  responsiveProperties,
  responsiveStyle,
  cssLength,
} from "@sharadox/graphical-user-interface-web-library/responsive";

test("a value, or each value per breakpoint, turned into another", () => {
  const twice = (each: number) => each * 2;
  expect(responsiveMap(4, twice)).toBe(8);
  expect(responsiveMap({ base: 1, 640: 2 }, twice)).toEqual({ base: 2, 640: 4 });
});

test("one value is the base attribute", () => {
  expect(responsiveAttributes("data-size", "small")).toEqual({ "data-size": "small" });
  expect(responsiveAttributes("data-gap", 8)).toEqual({ "data-gap": "8" });
});

test("values per breakpoint become one attribute per breakpoint", () => {
  expect(responsiveAttributes("data-size", { base: "small", 960: "large", 640: "medium" })).toEqual({
    "data-size": "small",
    "data-size-640": "medium",
    "data-size-960": "large",
  });
});

test("nothing given, or only a fallback, gives the fallback alone", () => {
  expect(responsiveAttributes("data-size", undefined)).toEqual({});
  expect(responsiveAttributes("data-size", undefined, "medium")).toEqual({ "data-size": "medium" });
  expect(responsiveAttributes("data-size", { 640: "large" })).toEqual({ "data-size-640": "large" });
  expect(responsiveAttributes("data-size", { 640: "large" }, "medium")).toEqual({
    "data-size": "medium",
    "data-size-640": "large",
  });
});

test("a free value (a track list, a length) becomes custom properties: its base always, each breakpoint marked", () => {
  // The base is always written, the fallback when none is given, so a piece never takes its parent's value.
  expect(responsiveProperties("grid-columns", undefined, "none")).toEqual({
    style: { "--grid-columns-base": "none" },
    attributes: {},
  });
  expect(responsiveProperties("grid-columns", 3, "none", (count) => `repeat(${count}, 1fr)`)).toEqual({
    style: { "--grid-columns-base": "repeat(3, 1fr)" },
    attributes: {},
  });
  expect(responsiveProperties("grid-columns", { 960: "1fr 2fr", base: "1fr", 640: "1fr 1fr" }, "none")).toEqual({
    style: {
      "--grid-columns-base": "1fr",
      "--grid-columns-640": "1fr 1fr",
      "--grid-columns-960": "1fr 2fr",
    },
    attributes: { "data-grid-columns-640": "", "data-grid-columns-960": "" },
  });
  expect(responsiveProperties("grid-columns", { 640: "1fr 1fr" }, "none").style).toEqual({
    "--grid-columns-base": "none",
    "--grid-columns-640": "1fr 1fr",
  });
});

test("several free values at once: their custom properties and attributes together", () => {
  expect(
    responsiveStyle([
      ["grid-columns", { base: 2, 960: 4 }, "none", (count: number) => `repeat(${count}, 1fr)`],
      ["grid-areas", undefined, "none"],
    ]),
  ).toEqual({
    style: {
      "--grid-columns-base": "repeat(2, 1fr)",
      "--grid-columns-960": "repeat(4, 1fr)",
      "--grid-areas-base": "none",
    },
    attributes: { "data-grid-columns-960": "" },
  });
});

test("a length: pixels from a number, any CSS length as written", () => {
  expect(cssLength(240)).toBe("240px");
  expect(cssLength("16rem")).toBe("16rem");
});
