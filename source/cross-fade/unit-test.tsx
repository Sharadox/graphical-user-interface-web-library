import { join } from "node:path";
import { compile } from "sass";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { CrossFade } from "@sharadox/graphical-user-interface-web-library/cross-fade";

afterEach(cleanup);

test("every content lies in the same place, so its size never jumps; only the shown one is seen and heard", () => {
  const { container, rerender } = render(<CrossFade shown="copy" items={{ copy: "Copy", copied: "✓" }} />);
  const [copy, copied] = [...container.firstElementChild!.children];
  expect(copy!.hasAttribute("data-shown")).toBe(true);
  expect(copied!.getAttribute("aria-hidden")).toBe("true");
  rerender(<CrossFade shown="copied" items={{ copy: "Copy", copied: "✓" }} />);
  expect(copy!.hasAttribute("data-shown")).toBe(false);
  expect(copy!.getAttribute("aria-hidden")).toBe("true");
  expect(copied!.hasAttribute("data-shown")).toBe(true);
});

test("the old content fades out, then the new one fades in", () => {
  const sheet = compile(join(process.cwd(), "source/cross-fade/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/display: inline-grid/);
  // Its items' elements (a copy button's icon and words) sit as far apart as where it sits: the grid passes the gap
  // on (it holds them all in one cell, so none of its own shows).
  expect(sheet).toMatch(/\.crossFade\) \{[^}]*gap: inherit;/);
  expect(sheet).toMatch(/\.item\) \{[^}]*gap: inherit;/);
  expect(sheet).toMatch(/grid-area: 1\/1/);
  expect(sheet).toMatch(/opacity: 0;\s*visibility: hidden;/);
  expect(sheet).toMatch(
    /\[data-shown\][^{]*\{[^}]*opacity: 1;[^}]*visibility: visible;[^}]*transition-delay: var\(--quick-duration\)/,
  );
});
