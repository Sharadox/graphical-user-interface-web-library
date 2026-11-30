import { expect, test } from "vitest";
import { colorIcon, colorRole } from "@sharadox/graphical-user-interface-web-library/color-icon";

test("the role colors have their icons; any other color, and none, has none", () => {
  expect(colorIcon("success")).toBe("check");
  expect(colorIcon("information")).toBe("bell");
  expect(colorIcon("warn")).toBe("warning");
  expect(colorIcon("error")).toBe("warning");
  expect(colorIcon("red")).toBeUndefined();
  expect(colorIcon("index")).toBeUndefined();
  expect(colorIcon(undefined)).toBeUndefined();
});

test("only error and warn are urgent (an alert); every other color is polite (a status)", () => {
  expect(colorRole("error")).toBe("alert");
  expect(colorRole("warn")).toBe("alert");
  expect(colorRole("success")).toBe("status");
  expect(colorRole(undefined)).toBe("status");
});
