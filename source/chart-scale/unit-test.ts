import { expect, test } from "vitest";
import { niceTicks, scale } from "@sharadox/graphical-user-interface-web-library/chart-scale";

test("round ticks covering the values, about five of them", () => {
  expect(niceTicks(0, 87)).toEqual([0, 20, 40, 60, 80, 100]);
  expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  expect(niceTicks(-30, 45)).toEqual([-40, -20, 0, 20, 40, 60]);
  expect(niceTicks(0, 1000)).toEqual([0, 200, 400, 600, 800, 1000]);
  expect(niceTicks(0, 23)).toEqual([0, 5, 10, 15, 20, 25]);
  expect(niceTicks(0, 7)).toEqual([0, 2, 4, 6, 8]);
  expect(niceTicks(0, 12, 4)).toEqual([0, 5, 10, 15]);
  expect(niceTicks(0, 0.03)).toEqual([0, 0.01, 0.02, 0.03]);
  // Nothing to span: one step on either side of it, or 0 to 1.
  expect(niceTicks(5, 5)).toEqual([4, 4.5, 5, 5.5, 6]);
  expect(niceTicks(0, 0)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
});

test("a linear scale from a domain to a range, either way round", () => {
  const along = scale([0, 100], [0, 200]);
  expect(along(50)).toBe(100);
  expect(scale([0, 100], [200, 0])(25)).toBe(150);
  expect(scale([3, 3], [0, 10])(3)).toBe(0);
});
