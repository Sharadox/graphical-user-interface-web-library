import { join } from "node:path";
import { compile } from "sass";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Separator } from "@sharadox/graphical-user-interface-web-library/separator";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("a horizontal line by default (a separator), in the line style and a color", () => {
  render(<Separator line="dashed" color="red" />);
  const rule = screen.getByRole("separator");
  expect(rule.getAttribute("aria-orientation")).toBeNull();
  expect(rule.getAttribute("data-style-line")).toBe("dashed");
  expect(rule.getAttribute("data-color")).toBe("red");
});

test("vertical, between items in a row", () => {
  render(<Separator orientation="vertical" className="custom" />);
  const rule = screen.getByRole("separator");
  expect(rule.getAttribute("aria-orientation")).toBe("vertical");
  expect(rule.getAttribute("data-orientation")).toBe("vertical");
  expect(rule.getAttribute("data-color")).toBe("index");
  expect(rule.className).toContain("custom");
});

test("a gradient color's separator is its gradient in every line style where a background clips to a border's dots and dashes; elsewhere on a whole line only", () => {
  const sheet = compile(join(process.cwd(), "source/separator/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css.replace(/\s+/g, " ");
  const [fallback, supported = ""] = sheet.split("@supports (background-clip: border-area)");
  // Elsewhere, dotted and dashed lines keep the flat border color.
  expect(fallback).toMatch(
    /border: 0 var\(--line-style\) color-mix\(in srgb, transparent calc\(var\(--current-color-gradient-weight\) \* var\(--line-solid\)\), var\(--current-border-color\)\);/,
  );
  expect(fallback).toMatch(/border-block-start-width: var\(--line-thickness\);/);
  expect(fallback).toMatch(/background: var\(--current-transparent-color-gradient, none\) border-box/);
  expect(fallback).toMatch(/background-size: calc\(var\(--line-solid\) \* 100%\) calc\(var\(--line-solid\) \* 100%\)/);
  expect(supported).toContain(
    ".separator { border-color: color-mix(in srgb, transparent var(--current-color-gradient-weight), var(--current-border-color)); background: var(--current-transparent-color-gradient, none) border-box; background-clip: border-area; }",
  );
  // Vertical moves the line to another side only: its style and color stay.
  expect(sheet).toContain(
    ".separator[data-orientation=vertical] { border-block-start-width: 0; border-inline-start-width: var(--line-thickness); }",
  );
});

test("takes a color style and corner too", () => {
  render(<Separator colorStyle="black" />);
  expect(screen.getByRole("separator").getAttribute("data-style-color")).toBe("black");
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  // A line holds no content: no prefix, suffix or icon, and no glow inside it (an hr holds nothing); its glow
  // glows outside, below.
  buildsOnBox(
    (base) => <Separator {...base} />,
    (container) => container.querySelector("[role=separator]")!,
    // A line (an hr) holds nothing, not even an indicator.
    { without: ["prefix", "suffix", "icon", "glow", "indicator"] },
  );
  const { container } = render(<Separator glow />);
  expect(container.querySelector("hr + [data-glow]")).not.toBeNull();
});

test("it is an hr, the line's own element (as can still change it)", () => {
  render(<Separator />);
  expect(screen.getByRole("separator").tagName).toBe("HR");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Separator {...base} />,
    (container) => container.querySelector("[role=separator]")!,
  );
});

test("its line is never curved, whatever corner it is given: only outlines follow the corner style", () => {
  const sheet = compile(join(process.cwd(), "source/separator/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // A plain class, beating the box's own (zero-weight) corners.
  expect(sheet).toMatch(/(^|\n)\.separator \{[^}]*border-radius: 0;/);
});
