import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { ChartSvgRenderer } from "@sharadox/graphical-user-interface-web-library/chart-svg-renderer";
import type { ChartMarkStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";
import type { ChartMark, ChartModel } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const model: ChartModel = {
  kind: "line",
  marks: [
    {
      role: "bar",
      shape: { kind: "rectangle", x: 0, y: 10, width: 4, height: 30 },
      color: "red",
      group: 0,
      item: 0,
      grow: "up",
    },
    { role: "point", shape: { kind: "circle", x: 5, y: 6, radius: 2 }, color: "red", group: 0, item: 1 },
    { role: "point", shape: { kind: "circle", x: 7, y: 6, radius: 2 }, color: "red", group: 0, item: 2 },
    { role: "point", shape: { kind: "circle", x: 9, y: 6, radius: 2 }, color: "red", group: 0, item: 3, quiet: true },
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

const draw = (statusOf: (mark: ChartMark) => ChartMarkStatus) =>
  render(
    <svg>
      <ChartSvgRenderer
        model={model}
        statusOf={statusOf}
        look={(role, color, status, own) => ({ color, "data-look": `${role} ${status}`, className: "mine", ...own })}
        paint={(name) => ({ "data-chart-paint": name })}
      />
    </svg>,
  );

test("marks drawn alike share one Box group carrying their look; each mark is a lean element of its shape", () => {
  const { container } = draw(() => "rest");
  const groups = [...container.querySelectorAll("[data-chart-group]")];
  expect(groups.map((group) => group.getAttribute("data-look"))).toEqual([
    "bar rest",
    "point rest",
    "slice rest",
    "area rest",
    "line rest",
  ]);
  expect(groups.every((group) => group.tagName.toLowerCase() === "g" && group.classList.contains("mine"))).toBe(true);
  expect(groups[0]!.getAttribute("data-chart-paint")).toBe("group-0");
  const [bar, ...points] = [...container.querySelectorAll("[data-chart-item]")];
  expect(bar!.tagName.toLowerCase()).toBe("rect");
  expect(bar!.getAttribute("class")).not.toContain("box");
  expect(bar!.getAttribute("data-grow")).toBe("up");
  expect((bar as SVGElement).style.getPropertyValue("--chart-mark-half")).toBe("2px");
  // A quiet point rests unseen.
  expect(points.map((point) => point.getAttribute("data-chart-item"))).toEqual(["1", "2"]);
  expect(container.querySelector("[data-chart-group] path[fill-rule]")!.getAttribute("fill-rule")).toBe("evenodd");
  expect(container.querySelector("[data-area]")).not.toBeNull();
  expect(container.querySelector("[data-line]")!.getAttribute("pathLength")).toBe("1");
});

test("the mark hovered rests in its focus with the others, and is drawn again over everything in its hover look", () => {
  const { container } = draw((mark) => (mark.item === 3 ? "hover" : mark.role === "point" ? "self" : "other"));
  const overlay = container.querySelector("[data-chart-overlay]")!;
  expect(overlay.getAttribute("data-look")).toBe("point hover");
  expect(overlay.getAttribute("data-chart-paint")).toBe("overlay");
  expect(overlay.parentElement!.lastElementChild).toBe(overlay);
  expect(overlay.firstElementChild!.getAttribute("data-chart-overlay-item")).toBe("3");
  expect(overlay.firstElementChild!.hasAttribute("data-chart-item")).toBe(false);
  // Its series rests with it, focused.
  expect(
    container.querySelector("[data-chart-item='1']")!.closest("[data-chart-group]")!.getAttribute("data-look"),
  ).toBe("point self");
});

test("a group changing its look keeps its elements: thousands of marks never made again as the pointer moves", () => {
  const element = (status: ChartMarkStatus) => (
    <svg>
      <ChartSvgRenderer
        model={model}
        statusOf={() => status}
        look={(role, color, look) => ({ color, "data-look": look })}
        paint={() => ({})}
      />
    </svg>
  );
  const { container, rerender } = render(element("rest"));
  const before = container.querySelector("[data-chart-item='1']");
  rerender(element("self"));
  expect(container.querySelector("[data-chart-item='1']")).toBe(before);
  expect(before!.closest("[data-chart-group]")!.getAttribute("data-look")).toBe("self");
});
