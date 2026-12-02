import { expect, test } from "vitest";
import { SIZES, sizeDown } from "@sharadox/graphical-user-interface-web-library/size";

test("the interactive sizes, named by their height in pixels, smallest first", () => {
  expect(SIZES).toEqual([16, 24, 32, 48]);
});

test("one size down: the next smaller size, the smallest at the least", () => {
  expect(sizeDown(48)).toBe(32);
  expect(sizeDown(32)).toBe(24);
  expect(sizeDown(24)).toBe(16);
  expect(sizeDown(16)).toBe(16);
});
