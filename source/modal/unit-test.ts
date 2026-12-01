import { expect, test } from "vitest";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

/** Every piece with a backdrop: each builds on the modal and takes its backdrop. */
const PIECES = ["dialog", "drawer"];

/** A style sheet's backdrop rules (its look, not its animations), as written. */
const backdrop = (sheet: string) =>
  [...sheet.matchAll(/^(:where\(\.dialog\)[^{]*::backdrop) \{([^}]*)\}/gm)].map(([, selector, body]) => [
    selector,
    body!.trim().split(/;\s*/).filter(Boolean),
  ]);

test("every piece with a backdrop has one and the same: the page's background color's see-through tint, glassed", () => {
  const [first, ...others] = PIECES.map((piece) => backdrop(compiledStyle(piece)));
  for (const other of others) expect(other).toEqual(first);
  expect(first).toEqual([
    [
      ":where(.dialog)::backdrop",
      [
        "--backdrop-alpha: var(--background-transparent-active-color-rgb-alpha)",
        "background: rgb(var(--background-background-color-rgb)/var(--backdrop-alpha))",
        "-webkit-backdrop-filter: blur(var(--glass-blur))",
        "backdrop-filter: blur(var(--glass-blur))",
      ],
    ],
    // With opaque transparency (on by default) only its background color's alpha flips: 15% becomes 85%. Its blur and
    // everything else stay.
    [
      ":where(.dialog)[data-opaque-transparency]::backdrop",
      ["--backdrop-alpha: calc(100% - var(--background-transparent-active-color-rgb-alpha))"],
    ],
  ]);
});
