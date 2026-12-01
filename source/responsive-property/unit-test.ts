import { expect, test } from "vitest";
import { RESPONSIVE_PROPERTIES } from "@sharadox/graphical-user-interface-web-library/responsive-property";

test("every custom property a piece sets per breakpoint, each named once", () => {
  expect(RESPONSIVE_PROPERTIES).toContain("grid-columns");
  expect(RESPONSIVE_PROPERTIES).toContain("grid-item-column-span");
  expect(RESPONSIVE_PROPERTIES).toContain("image-ratio");
  expect(new Set(RESPONSIVE_PROPERTIES).size).toBe(RESPONSIVE_PROPERTIES.length);
});
