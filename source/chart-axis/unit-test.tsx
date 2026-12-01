import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { ChartAxis } from "@sharadox/graphical-user-interface-web-library/chart-axis";
import { chartLayout } from "@sharadox/graphical-user-interface-web-library/chart-layout";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

test("its grid lines and axis line are straight to their ends, never rounded: only outlines follow the corner style", () => {
  const sheet = compiledStyle("chart-axis");
  expect(sheet).toMatch(/\.grid line \{[^}]*stroke-linecap: butt;/);
  expect(sheet).toMatch(/\.baseline \{[^}]*stroke-linecap: butt;/);
});

test("draws its layout: the grid, the baseline and the words where it put them, always read left to right", () => {
  const layout = chartLayout({
    width: 400,
    height: 200,
    fontSize: 10,
    categories: ["A"],
    lowest: 0,
    highest: 10,
    valueText: String,
    direction: "right-to-left",
    axes: true,
    grid: true,
  });
  const { container } = render(
    <svg>
      <ChartAxis layout={layout} />
    </svg>,
  );
  expect(container.querySelectorAll("[data-grid] line")).toHaveLength(layout.grid.length);
  expect(container.querySelector("[data-baseline]")!.getAttribute("y1")).toBe(String(layout.baseline));
  const first = container.querySelector("[data-axis] text")!;
  expect([first.getAttribute("x"), first.getAttribute("text-anchor"), first.getAttribute("dominant-baseline")]).toEqual(
    [String(layout.labels[0]!.x), "start", "middle"],
  );
  expect(compiledStyle("chart-axis")).toMatch(/\.axis text \{[^}]*direction: ltr/);
});
