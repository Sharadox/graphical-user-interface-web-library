import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { GridItem } from "@sharadox/graphical-user-interface-web-library/grid-item";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const own = (element: Element) => {
  const style = (element as HTMLElement).style;
  return Object.fromEntries(
    Array.from({ length: style.length }, (_, index) => style.item(index)).map((name) => [
      name,
      style.getPropertyValue(name),
    ]),
  );
};

test("a plain item: placed by its grid's flow, aligned as its grid says", () => {
  const { container } = render(<GridItem>One</GridItem>);
  const item = container.firstElementChild!;
  expect(item.hasAttribute("data-grid-item")).toBe(true);
  expect(item.hasAttribute("data-variant")).toBe(false);
  // Lines default to its area (auto without one); its end to its span, its span to its area.
  expect(own(item)).toEqual({
    "--grid-item-area-base": "auto",
    "--grid-item-column-span-base": "var(--grid-item-area)",
    "--grid-item-column-start-base": "var(--grid-item-area)",
    "--grid-item-column-end-base": "var(--grid-item-column-span)",
    "--grid-item-row-span-base": "var(--grid-item-area)",
    "--grid-item-row-start-base": "var(--grid-item-area)",
    "--grid-item-row-end-base": "var(--grid-item-row-span)",
    "--grid-item-justify-self-base": "auto",
    "--grid-item-align-self-base": "auto",
  });
});

test("its area, spans, lines and own alignment, each per breakpoint", () => {
  const { container } = render(
    <GridItem
      area={{ base: "main", 960: "side" }}
      columnSpan={{ base: 1, 640: 2 }}
      columnStart={1}
      columnEnd={{ 960: -1 }}
      rowSpan={3}
      rowStart="content-start"
      rowEnd={4}
      placeSelf="end"
      justifySelf={{ base: "start", 960: "stretch" }}
    />,
  );
  const item = container.firstElementChild!;
  expect(own(item)).toEqual(
    expect.objectContaining({
      "--grid-item-area-base": "main",
      "--grid-item-area-960": "side",
      "--grid-item-column-span-base": "span 1",
      "--grid-item-column-span-640": "span 2",
      "--grid-item-column-start-base": "1",
      "--grid-item-column-end-base": "var(--grid-item-column-span)",
      "--grid-item-column-end-960": "-1",
      "--grid-item-row-span-base": "span 3",
      "--grid-item-row-start-base": "content-start",
      "--grid-item-row-end-base": "4",
      "--grid-item-justify-self-base": "start",
      "--grid-item-justify-self-960": "stretch",
      "--grid-item-align-self-base": "end",
    }),
  );
  expect(item.hasAttribute("data-grid-item-column-end-960")).toBe(true);
});

test("its style: its lines and alignment from its values, each from its base", () => {
  const sheet = compiledStyle("grid-item");
  for (const [property, value] of [
    ["grid-column-start", "var(--grid-item-column-start)"],
    ["grid-column-end", "var(--grid-item-column-end)"],
    ["grid-row-start", "var(--grid-item-row-start)"],
    ["grid-row-end", "var(--grid-item-row-end)"],
    ["justify-self", "var(--grid-item-justify-self)"],
    ["align-self", "var(--grid-item-align-self)"],
  ])
    expect(sheet).toContain(`${property}: ${value}`);
  expect(sheet).toMatch(/:where\(\.item\) \{\s*--grid-item-area: var\(--grid-item-area-base\)/);
});

test("it builds on Box: every base property reaches it and wins", () => {
  buildsOnBox(
    (base) => <GridItem {...base}>One</GridItem>,
    (container) => container.querySelector("[data-grid-item]")!,
  );
});

test("it is a layout box, enabled like every box nothing presses, unless given a state", () => {
  followsThePointer(
    (base) => <GridItem {...base} />,
    (container) => container.firstElementChild!,
  );
});
