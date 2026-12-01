import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Grid } from "@sharadox/graphical-user-interface-web-library/grid";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

/** The custom properties set on an element's own style. */
const own = (element: Element) => {
  const style = (element as HTMLElement).style;
  return Object.fromEntries(
    [...Array.from({ length: style.length }, (_, index) => style.item(index))].map((name) => [
      name,
      style.getPropertyValue(name),
    ]),
  );
};

test("a plain grid: one column, items stretched to fill their cells, the tracks centered, a row flow, the box's gap", () => {
  const { container } = render(
    <Grid>
      <span>One</span>
    </Grid>,
  );
  const grid = container.firstElementChild!;
  expect(grid.tagName).toBe("DIV");
  expect(grid.hasAttribute("data-grid")).toBe(true);
  // A layout box: no variant of its own.
  expect(grid.hasAttribute("data-variant")).toBe(false);
  expect(own(grid)).toEqual({
    "--grid-columns-base": "none",
    "--grid-rows-base": "none",
    "--grid-column-minimum-base": "240px",
    "--grid-row-minimum-base": "240px",
    "--grid-areas-base": "none",
    "--grid-auto-flow-base": "row",
    "--grid-auto-columns-base": "auto",
    "--grid-auto-rows-base": "auto",
    "--grid-row-gap-base": "var(--box-gap)",
    "--grid-column-gap-base": "var(--box-gap)",
    // Its items fill their cells (their row and their column); the tracks sit in the middle of the grid.
    "--grid-justify-items-base": "stretch",
    "--grid-align-items-base": "stretch",
    "--grid-justify-content-base": "center",
    "--grid-align-content-base": "center",
  });
});

test("columns and rows: a count of equal tracks, as many as fit at a minimum, or any track list, per breakpoint", () => {
  const { container, rerender } = render(<Grid columns={{ base: 1, 640: "auto-fit", 960: "240px 1fr" }} rows={3} />);
  const grid = () => container.firstElementChild!;
  expect(own(grid())).toEqual(
    expect.objectContaining({
      "--grid-columns-base": "repeat(1, minmax(0, 1fr))",
      "--grid-columns-640": "repeat(auto-fit, minmax(min(var(--grid-column-minimum), 100%), 1fr))",
      "--grid-columns-960": "240px 1fr",
      "--grid-rows-base": "repeat(3, minmax(0, 1fr))",
    }),
  );
  expect(grid().hasAttribute("data-grid-columns-640")).toBe(true);
  expect(grid().hasAttribute("data-grid-columns-960")).toBe(true);
  rerender(<Grid columns="auto-fill" columnMinimum={{ base: 160, 960: "20rem" }} rows="auto-fit" rowMinimum={64} />);
  expect(own(grid())).toEqual(
    expect.objectContaining({
      "--grid-columns-base": "repeat(auto-fill, minmax(min(var(--grid-column-minimum), 100%), 1fr))",
      "--grid-column-minimum-base": "160px",
      "--grid-column-minimum-960": "20rem",
      "--grid-rows-base": "repeat(auto-fit, minmax(min(var(--grid-row-minimum), 100%), 1fr))",
      "--grid-row-minimum-base": "64px",
    }),
  );
});

test("areas: rows parted by commas, or CSS's own quoted rows; flow and implicit tracks", () => {
  const { container, rerender } = render(
    <Grid
      areas={{ base: "header, main", 960: "header header,  side main" }}
      autoFlow="column dense"
      autoColumns={120}
      autoRows="min-content"
    />,
  );
  const grid = () => container.firstElementChild!;
  expect(own(grid())).toEqual(
    expect.objectContaining({
      "--grid-areas-base": '"header" "main"',
      "--grid-areas-960": '"header header" "side main"',
      "--grid-auto-flow-base": "column dense",
      "--grid-auto-columns-base": "120px",
      "--grid-auto-rows-base": "min-content",
    }),
  );
  rerender(<Grid areas={'"a b" "c d"'} />);
  expect(own(grid())["--grid-areas-base"]).toBe('"a b" "c d"');
});

test("gaps from the scale, each axis apart; alignment of items and tracks, the specific over the shorthand", () => {
  const { container } = render(
    <Grid
      gap={16}
      rowGap={{ base: 8, 960: 32 }}
      placeItems="stretch"
      justifyItems={{ base: "start", 640: "end" }}
      placeContent="space-between"
      alignContent="end"
    />,
  );
  const grid = container.firstElementChild!;
  expect(grid.getAttribute("data-gap")).toBe("16");
  expect(own(grid)).toEqual(
    expect.objectContaining({
      "--grid-row-gap-base": "var(--scale-8)",
      "--grid-row-gap-960": "var(--scale-32)",
      "--grid-column-gap-base": "var(--box-gap)",
      "--grid-justify-items-base": "start",
      "--grid-justify-items-640": "end",
      "--grid-align-items-base": "stretch",
      "--grid-justify-content-base": "space-between",
      "--grid-align-content-base": "end",
    }),
  );
});

test("a style passed joins its own, and wins", () => {
  const { container } = render(<Grid columns={2} style={{ color: "red", "--grid-columns-base": "1fr" } as never} />);
  const style = own(container.firstElementChild!);
  expect(style.color).toBe("red");
  expect(style["--grid-columns-base"]).toBe("1fr");
});

test("its style: a grid from its values, also inside its content when it has sections", () => {
  const sheet = compiledStyle("grid");
  expect(sheet).toMatch(/display: grid/);
  for (const [property, value] of [
    ["grid-template-columns", "var(--grid-columns)"],
    ["grid-template-rows", "var(--grid-rows)"],
    ["grid-template-areas", "var(--grid-areas)"],
    ["grid-auto-flow", "var(--grid-auto-flow)"],
    ["grid-auto-columns", "var(--grid-auto-columns)"],
    ["grid-auto-rows", "var(--grid-auto-rows)"],
    ["row-gap", "var(--grid-row-gap)"],
    ["column-gap", "var(--grid-column-gap)"],
    ["justify-items", "var(--grid-justify-items)"],
    ["align-items", "var(--grid-align-items)"],
    ["justify-content", "var(--grid-justify-content)"],
    ["align-content", "var(--grid-align-content)"],
  ])
    expect(sheet).toContain(`${property}: ${value}`);
  // Each value starts from its base (a breakpoint's replaces it, from the interface's style sheet).
  expect(sheet).toContain("--grid-columns: var(--grid-columns-base)");
  expect(sheet).toContain("--grid-align-content: var(--grid-align-content-base)");
  // With a prefix or a suffix, the box stays a flex row of its sections and its content is the grid.
  expect(sheet).toContain(".grid > :where([data-section=content])");
  expect(sheet).toContain(".grid:where(:not(:has(> [data-section])))");
  // The base at no weight, so a breakpoint's value (one attribute's weight) always wins.
  expect(sheet).toMatch(/:where\(\.grid\) \{\s*--grid-columns: var\(--grid-columns-base\)/);
});

test("it builds on Box: every base property but the flex box's alignment reaches it and wins", () => {
  buildsOnBox(
    (base) => (
      <Grid {...base}>
        <span>One</span>
      </Grid>
    ),
    (container) => container.querySelector("[data-grid]")!,
    { without: ["justify", "align", "wrap"] },
  );
});

test("it is a layout box, enabled like every box nothing presses, unless given a state", () => {
  followsThePointer(
    (base) => <Grid {...base} />,
    (container) => container.firstElementChild!,
  );
});
