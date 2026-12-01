import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { ChartSvgRenderer } from "@sharadox/graphical-user-interface-web-library/chart-svg-renderer";
import type { ChartModel } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const model: ChartModel = {
  kind: "line",
  marks: [
    {
      role: "bar",
      shape: { kind: "rectangle", x: 0, y: 10, width: 4, height: 30 },
      color: "red",
      group: 0,
      grow: "up",
    },
    { role: "point", shape: { kind: "circle", x: 5, y: 6, radius: 2 }, color: "red", group: 0, quiet: true },
    {
      role: "slice",
      shape: { kind: "sector", x: 50, y: 50, inner: 0, outer: 10, from: 0, to: 2 * Math.PI },
      color: "red",
      group: 0,
    },
    {
      role: "area",
      shape: { kind: "area", points: [{ x: 0, y: 0 }], baseline: 9, along: "x" },
      color: "red",
      group: 0,
    },
    {
      role: "line",
      shape: {
        kind: "line",
        points: [
          { x: 0, y: 0 },
          { x: 9, y: 9 },
        ],
      },
      color: "red",
      group: 0,
    },
  ],
  items: [],
};

test("each mark drawn as its shape, a Box with its look; a bar knows half its smaller side for its corners", () => {
  const { container } = render(
    <svg>
      <ChartSvgRenderer
        model={model}
        look={(mark) => ({ color: mark.color, className: "mine", style: { opacity: 1 } })}
      />
    </svg>,
  );
  const [bar, point, slice, area, line] = [...container.querySelector("[data-marks]")!.children];
  expect(bar!.tagName.toLowerCase()).toBe("rect");
  expect(bar!.getAttribute("data-grow")).toBe("up");
  expect((bar as SVGElement).style.getPropertyValue("--chart-mark-half")).toBe("2px");
  expect((bar as SVGElement).style.opacity).toBe("1");
  expect(bar!.classList).toContain("mine");
  expect(bar!.getAttribute("data-color")).toBe("red");
  expect([point!.tagName.toLowerCase(), point!.getAttribute("r"), point!.getAttribute("data-quiet")]).toEqual([
    "circle",
    "2",
    "",
  ]);
  expect(slice!.getAttribute("fill-rule")).toBe("evenodd");
  expect(area!.hasAttribute("data-area")).toBe(true);
  expect([line!.getAttribute("d"), line!.getAttribute("pathLength")]).toEqual(["M 0 0 L 9 9", "1"]);
});
