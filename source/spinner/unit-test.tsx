import { join } from "node:path";
import { compile } from "sass";
import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Spinner } from "@sharadox/graphical-user-interface-web-library/spinner";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

test("eight bars in a circle, each starting its fade one eighth later, hidden from screen readers", () => {
  const { container } = render(<Spinner className="custom" />);
  const spinner = container.firstElementChild!;
  expect(spinner.getAttribute("aria-hidden")).toBe("true");
  expect(spinner.getAttribute("data-spinner")).toBe("");
  expect(spinner.className).toContain("custom");
  const bars = [...spinner.children] as HTMLElement[];
  expect(bars).toHaveLength(8);
  expect(bars.map((bar) => bar.style.getPropertyValue("--spinner-bar"))).toEqual([
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
  ]);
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
