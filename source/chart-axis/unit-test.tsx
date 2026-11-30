import { expect, test } from "vitest";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

test("its grid lines and axis line are straight to their ends, never rounded: only outlines follow the corner style", () => {
  const sheet = compiledStyle("chart-axis");
  expect(sheet).toMatch(/\.grid line \{[^}]*stroke-linecap: butt;/);
  expect(sheet).toMatch(/\.baseline \{[^}]*stroke-linecap: butt;/);
});
