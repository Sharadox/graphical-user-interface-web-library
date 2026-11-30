import { expect, test } from "vitest";
import { defineInterface } from "@sharadox/graphical-user-interface-web-library/interface-configuration";
import {
  gradientLine,
  interfaceGradientId,
  interfaceGradients,
} from "@sharadox/graphical-user-interface-web-library/interface-gradient";

test("a gradient color's paint server has one id per color", () => {
  expect(interfaceGradientId("rainbow")).toBe("interface-gradient-rainbow");
});

test("the line a CSS angle draws across a box, from 0 to 1 of its sides", () => {
  expect(gradientLine("90deg")).toEqual({ x1: 0, y1: 0.5, x2: 1, y2: 0.5 });
  expect(gradientLine("180deg")).toEqual({ x1: 0.5, y1: 0, x2: 0.5, y2: 1 });
  expect(gradientLine("0.5turn")).toEqual({ x1: 0.5, y1: 0, x2: 0.5, y2: 1 });
  expect(gradientLine("0deg")).toEqual({ x1: 0.5, y1: 1, x2: 0.5, y2: 0 });
  // Anything else (a variable, a keyword) draws the default: to the right.
  expect(gradientLine("var(--angle)")).toEqual(gradientLine("90deg"));
  expect(gradientLine(undefined)).toEqual(gradientLine("90deg"));
});

test("every gradient color's paint server: its colors at its alpha, along the interface's angle; none for flat colors", () => {
  const gradients = interfaceGradients(defineInterface());
  expect(gradients.map((each) => each.id)).toEqual(["interface-gradient-rainbow"]);
  expect(gradients[0]!.line).toEqual(gradientLine("90deg"));
  expect(gradients[0]!.stops).toEqual(
    ["red", "yellow", "green", "cyan", "blue", "magenta"].map(
      (stop) => `rgb(var(--${stop}-color-rgb) / var(--rainbow-color-rgb-alpha))`,
    ),
  );
  const gold = interfaceGradients(
    defineInterface({
      values: { "gradient-angle": "180deg" },
      colors: { gold: { rgb: { white: "180 140 60", black: "212 175 90" }, gradient: ["gold", "yellow"] } },
    }),
  ).find((each) => each.id === "interface-gradient-gold")!;
  expect(gold.line).toEqual(gradientLine("180deg"));
  expect(gold.stops).toEqual([
    "rgb(var(--gold-color-rgb) / var(--gold-color-rgb-alpha))",
    "rgb(var(--yellow-color-rgb) / var(--gold-color-rgb-alpha))",
  ]);
});
