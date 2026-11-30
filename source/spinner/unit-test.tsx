import { join } from "node:path";
import { compile } from "sass";
import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Icon } from "@sharadox/icon-web-library/icon";
import { Spinner } from "@sharadox/graphical-user-interface-web-library/spinner";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

test("the spinner icon's eight bars, each its own path, numbered in order, hidden from screen readers", () => {
  const { container } = render(<Spinner className="custom" />);
  const spinner = container.firstElementChild!;
  expect(spinner.getAttribute("aria-hidden")).toBe("true");
  expect(spinner.getAttribute("data-spinner")).toBe("");
  expect(spinner.className).toContain("custom");
  // The icon library's spinner, drawn inline: the very icon, in every corner style.
  const { container: icon } = render(<Icon name="spinner" />);
  const svg = spinner.querySelector(":scope > svg")!;
  expect(svg.innerHTML).toBe(icon.firstElementChild!.innerHTML);
  // Its corner follows the current corner style like every icon's: the three versions, the page showing one.
  const versions = [...svg.children] as SVGElement[];
  expect(versions).toHaveLength(3);
  expect(versions.map((version) => version.style.getPropertyValue("display"))).toEqual([
    "var(--icon-corner-square, none)",
    "var(--icon-corner-rounded, inline)",
    "var(--icon-corner-circle, none)",
  ]);
  for (const version of versions) {
    const bars = [...version.children] as SVGElement[];
    expect(bars).toHaveLength(8);
    expect(bars.map((bar) => bar.style.getPropertyValue("--icon-part"))).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
    ]);
  }
});

test("each bar lights up in turn clockwise and fades, leaving a trail; slower under reduced motion, never still", () => {
  const sheet = compiledStyle("spinner");
  expect(sheet).toMatch(/\.spinner\) path \{[^}]*opacity: 0\.15;/);
  expect(sheet).toMatch(/\.spinner\) path \{[^}]*animation: trail var\(--spinner-duration\) linear infinite;/);
  expect(sheet).toMatch(
    /\.spinner\) path \{[^}]*animation-delay: calc\(var\(--icon-part\) \* var\(--spinner-duration\) \/ var\(--icon-parts\) - var\(--spinner-duration\)\);/,
  );
  expect(sheet).toMatch(/@keyframes trail \{\s*0% \{\s*opacity: 1;\s*\}\s*100% \{\s*opacity: 0\.15;/);
  expect(sheet).toMatch(
    /prefers-reduced-motion: reduce\) \{\s*:where\(\.spinner\) path \{\s*animation-duration: calc\(var\(--spinner-duration\) \* 2\);/,
  );
  // The size of the text around it.
  expect(sheet).toMatch(/:where\(\.spinner\) \{[^}]*inline-size: 1em;[^}]*block-size: 1em;/);
});

test("takes a color and a size", () => {
  const { container } = render(<Spinner color="red" size="large" />);
  expect(container.firstElementChild!.getAttribute("data-color")).toBe("red");
  expect(container.firstElementChild!.getAttribute("data-size")).toBe("large");
});

test("fades in wherever it shows (a loading button, a busy switch)", () => {
  const sheet = compile(join(process.cwd(), "source/spinner/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.spinner\)[^{]*\{[^}]*animation: [\w-]*presence-in/);
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  // Its bars are a drawing, not content: no prefix, suffix or icon around them.
  buildsOnBox(
    (base) => <Spinner {...base} />,
    (container) => container.querySelector("[data-spinner]")!,
    { without: ["prefix", "suffix", "icon"] },
  );
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Spinner as={undefined} />);
  expect(container.querySelector("[data-spinner]")!.tagName).toBe("SPAN");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Spinner {...base} />,
    (container) => container.querySelector("[data-spinner]")!,
  );
});
