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

test("a gradient color's separator is its gradient on a whole line, the flat border color on dotted and dashed ones", () => {
  const sheet = compile(join(process.cwd(), "source/separator/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /color-mix\(in srgb, transparent calc\(var\(--current-color-gradient-weight\) \* var\(--line-solid\)\), var\(--current-border-color\)\)/,
  );
  expect(sheet).toMatch(/background: var\(--current-transparent-color-gradient, none\) border-box/);
  expect(sheet).toMatch(/background-size: calc\(var\(--line-solid\) \* 100%\) calc\(var\(--line-solid\) \* 100%\)/);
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
    { without: ["prefix", "suffix", "icon", "glow"] },
  );
  const { container } = render(<Separator glow />);
  expect(container.querySelector("hr + [data-glow]")).not.toBeNull();
});

test("it is an hr, the line's own element (as can still change it)", () => {
  render(<Separator />);
  expect(screen.getByRole("separator").tagName).toBe("HR");
});

test("it follows the pointer by default, without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Separator {...base} />,
    (container) => container.querySelector("[role=separator]")!,
  );
});
