import { join } from "node:path";
import { compileString } from "sass";
import { expect, test } from "vitest";
import { BAR_SURFACE } from "@sharadox/graphical-user-interface-web-library/bar-surface";

test("the surface of what floats over the page as it scrolls: the page's background color's pressed tint, opaque", () => {
  // Its see-through alphas mirrored (opaque transparency): the pressed tint's 15% is 85%.
  expect(BAR_SURFACE).toEqual({
    state: "active",
    background: "index",
    backgroundColor: "background",
    opaqueTransparency: true,
  });
});

test("its glass, one source for every piece that wears it", () => {
  const css = compileString('@use "bar-surface"; .piece { @include bar-surface.glass; }', {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(css).toMatch(
    /\.piece \{\s*-webkit-backdrop-filter: blur\(var\(--glass-blur\)\);\s*backdrop-filter: blur\(var\(--glass-blur\)\);/,
  );
});
