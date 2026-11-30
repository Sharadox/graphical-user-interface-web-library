import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { LineChart } from "@sharadox/graphical-user-interface-web-library/line-chart";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const labels = ["Mon", "Tue", "Wed"];
const series = [
  { label: "Visits", values: [10, 40, 20] },
  { label: "Orders", values: [5, 8, 12], color: "success" },
];

const points = (container: HTMLElement) => [...container.querySelectorAll("[data-chart-item]")];
const number = (element: Element, name: string) => Number(element.getAttribute(name));

test("a line per series through a point on each value, each series in its color", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} />);
  expect(screen.getByRole("img", { name: "Traffic" })).toBeTruthy();
  const groups = [...container.querySelectorAll("[data-series]")];
  expect(groups.map((group) => group.getAttribute("data-color"))).toEqual(["index", "success"]);
  const line = groups[0]!.querySelector("[data-line]")!;
  expect(line.getAttribute("pathLength")).toBe("1");
  expect(line.getAttribute("d")!.match(/[ML]/g)).toEqual(["M", "L", "L"]);
  // Series by series, category by category.
  const all = points(container);
  expect(all).toHaveLength(6);
  expect(all.map((point) => point.tagName.toLowerCase())).toEqual(Array(6).fill("circle"));
  expect(all.map((point) => point.getAttribute("data-color"))).toEqual([
    "index",
    "index",
    "index",
    "success",
    "success",
    "success",
  ]);
  const [monday, tuesday, wednesday] = all;
  expect(number(monday!, "cx")).toBeLessThan(number(tuesday!, "cx"));
  expect(number(tuesday!, "cy")).toBeLessThan(number(wednesday!, "cy"));
  expect(number(monday!, "r")).toBeGreaterThan(0);
  expect(monday!.getAttribute("data-variant")).toBe("filled");
  expect(container.querySelector("[data-area]")).toBeNull();
});

test("an area under each line on request; points only while hovered without them", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} area points={false} />);
  const area = container.querySelector("[data-area]")!;
  expect(area.getAttribute("d")!.match(/[MLZ]/g)).toEqual(["M", "L", "L", "L", "L", "Z"]);
  expect(points(container)[0]!.getAttribute("data-quiet")).toBe("");
});

test("tips name the category and the series; the table holds every value; a legend for several series", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} currency="EUR" />);
  fireEvent.pointerEnter(points(container)[4]!);
  expect(screen.getByRole("tooltip").textContent).toBe("Tue · Orders: €8.00");
  expect([...container.querySelectorAll("tbody tr")].map((row) => row.firstElementChild!.textContent)).toEqual(labels);
  expect([...container.querySelector("[data-legend]")!.children].map((entry) => entry.textContent)).toEqual([
    "Visits",
    "Orders",
  ]);
});

test("a single category sits in the middle", () => {
  const { container } = render(<LineChart label="Traffic" labels={["Mon"]} series={[series[0]!]} />);
  expect(container.querySelector("[data-legend]")).toBeNull();
  expect(points(container)).toHaveLength(1);
});

test("the frame and each point build on Box", () => {
  buildsOnBox(
    (base) => <LineChart label="Traffic" labels={labels} series={series} {...(base as object)} />,
    (container) => container.querySelector("[data-chart]")!,
  );
  buildsOnBox(
    (base) => <LineChart label="Traffic" labels={labels} series={series} mark={base} />,
    (container) => container.querySelector("[data-chart-item]")!,
    // A point is a circle: it holds nothing, and its color is its series'.
    { without: ["prefix", "suffix", "icon", "color", "glow", "as"] },
  );
});

test("its style: lines in their color, areas in its tint, drawn in only where motion is welcome", () => {
  const sheet = compiledStyle("line-chart");
  expect(sheet).toMatch(/stroke: var\(--current-background-color\)/);
  expect(sheet).toMatch(/fill: var\(--current-transparent-color\)/);
  expect(sheet).toMatch(/fill: var\(--box-background\)/);
  expect(sheet).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
});

test("no categories: no line, no area, no point", () => {
  const { container } = render(<LineChart label="Nothing" labels={[]} series={series} area />);
  expect(points(container)).toHaveLength(0);
  expect(container.querySelector("[data-area]")).toBeNull();
});
