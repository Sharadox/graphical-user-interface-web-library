import { expect, test } from "vitest";
import { gradientLine, parseGradient } from "@sharadox/graphical-user-interface-web-library/chart-paint";

const RAINBOW = "linear-gradient(90deg, rgb(220 38 38 / 100%), rgb(202 138 4 / 100%), rgb(37 99 235 / 50%))";

test("a linear gradient's angle and stops, spread evenly unless placed", () => {
  expect(parseGradient(RAINBOW)).toEqual({
    angle: 90,
    stops: [
      { color: "rgb(220 38 38 / 100%)", offset: 0 },
      { color: "rgb(202 138 4 / 100%)", offset: 0.5 },
      { color: "rgb(37 99 235 / 50%)", offset: 1 },
    ],
  });
  expect(parseGradient(" linear-gradient(red 10%, blue)")).toEqual({
    angle: 180,
    stops: [
      { color: "red", offset: 0.1 },
      { color: "blue", offset: 1 },
    ],
  });
  expect(parseGradient("linear-gradient(0.25turn, red, blue)")!.angle).toBe(90);
  expect(parseGradient("linear-gradient(to right, red, blue)")!.angle).toBe(90);
  expect(parseGradient("linear-gradient(to top, red, blue)")!.angle).toBe(0);
  expect(parseGradient("linear-gradient(to left, red, blue)")!.angle).toBe(270);
  expect(parseGradient("linear-gradient(to bottom, red, blue)")!.angle).toBe(180);
  // To a corner: along the diagonal's general way.
  expect(parseGradient("linear-gradient(to top right, red, blue)")!.angle).toBe(45);
});

test("anything but a linear gradient with two stops is none", () => {
  expect(parseGradient("")).toBeUndefined();
  expect(parseGradient("none")).toBeUndefined();
  expect(parseGradient("initial")).toBeUndefined();
  expect(parseGradient("radial-gradient(red, blue)")).toBeUndefined();
  expect(parseGradient("linear-gradient(90deg, red)")).toBeUndefined();
});

test("the gradient's line across a drawing, as CSS draws it: through the middle, long enough to reach its corners", () => {
  expect(gradientLine(90, 200, 100)).toEqual({ x1: 0, y1: 50, x2: 200, y2: 50 });
  expect(gradientLine(180, 200, 100)).toEqual({ x1: 100, y1: 0, x2: 100, y2: 100 });
  const diagonal = gradientLine(45, 100, 100);
  expect(diagonal.x1).toBeCloseTo(0);
  expect(diagonal.y1).toBeCloseTo(100);
  expect(diagonal.x2).toBeCloseTo(100);
  expect(diagonal.y2).toBeCloseTo(0);
});
