import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { SkeletonValue } from "@sharadox/graphical-user-interface-web-library/skeleton-value";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("an inline shape as wide as the awaited text, read aloud when labelled", () => {
  render(<SkeletonValue label="Loading your name…" width="12ch" />);
  const shape = screen.getByRole("status", { name: "Loading your name…" });
  expect(shape.style.width).toBe("12ch");
  expect(shape.tagName).toBe("SPAN");
});

test("silent without a label; a circle for a picture", () => {
  const { container } = render(<SkeletonValue circle={72} />);
  const shape = container.firstElementChild as HTMLElement;
  expect(shape.getAttribute("aria-hidden")).toBe("true");
  expect(shape.style.width).toBe("72px");
  expect(shape.style.height).toBe("72px");
  expect(shape.className).toContain("circle");
  cleanup();
  const { container: plain } = render(<SkeletonValue />);
  expect((plain.firstElementChild as HTMLElement).style.width).toBe("8ch");
});

test("its light is one band across the screen that loops without a seam, so it never seems to start again", () => {
  const sheet = compile(join(process.cwd(), "source/skeleton-value/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/background-attachment: fixed/);
  expect(sheet).toMatch(/background-size: 100vw 100%/);
  expect(sheet).toMatch(/from \{\s*background-position-x: 0\b/);
  expect(sheet).toMatch(/to \{\s*background-position-x: 100vw/);
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes a color, color style and corner", () => {
  const { container } = render(<SkeletonValue color="red" colorStyle="black" corner="square" />);
  expect(looks(container.firstElementChild!)).toEqual(
    expect.objectContaining({ "data-color": "red", "data-style-color": "black", "data-style-corner": "square" }),
  );
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  // A shape standing for a value holds no content: no prefix, suffix or icon.
  buildsOnBox(
    (base) => <SkeletonValue label="Loading" {...base} />,
    (container) => container.querySelector("[role=status]")!,
    { without: ["prefix", "suffix", "icon"] },
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<SkeletonValue label="Loading" color={undefined} />);
  expect(screen.getByRole("status").getAttribute("data-color")).toBe("index");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <SkeletonValue label="Loading" {...base} />,
    (container) => container.querySelector("[role=status]")!,
  );
});
