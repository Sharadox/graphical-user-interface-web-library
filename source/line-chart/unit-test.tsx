import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LineChart } from "@sharadox/graphical-user-interface-web-library/line-chart";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { hover, leave, pointTo } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const labels = ["Mon", "Tue", "Wed"];
const series = [
  { label: "Visits", values: [10, 40, 20] },
  { label: "Orders", values: [5, 8, 12], color: "success" },
];

const points = (container: HTMLElement) => [...container.querySelectorAll("[data-chart-item]")];
const number = (element: Element, name: string) => Number(element.getAttribute(name));

test("a gradient color paints its line (and its points) with its gradient", () => {
  const gradient = "linear-gradient(90deg, rgb(220 38 38 / 100%), rgb(37 99 235 / 100%))";
  vi.stubGlobal(
    "getComputedStyle",
    (element: Element) =>
      ({
        direction: "ltr",
        fontSize: "14px",
        getPropertyValue: (name: string) =>
          element.getAttribute("data-color") === "rainbow" && name === "--current-color-gradient" ? gradient : "",
      }) as unknown as CSSStyleDeclaration,
  );
  const { container } = render(
    <LineChart label="Traffic" labels={labels} series={[{ ...series[0]!, color: "rainbow" }, series[1]!]} />,
  );
  const [rainbow, plain] = [...container.querySelectorAll<SVGElement>("[data-line]")];
  expect(rainbow!.style.getPropertyValue("--chart-mark-paint")).toMatch(/^url\(#[\w-]+\)$/);
  expect(plain!.style.getPropertyValue("--chart-mark-paint")).toBe("");
  // Its points read the box's own paint first, else the color's.
  expect(points(container)[0]!.getAttribute("style")).toMatch(/--chart-mark-paint: url\(#[\w-]+\)/);
  expect(compiledStyle("chart-svg-renderer")).toMatch(
    /\.line \{[^}]*stroke: var\(--chart-mark-paint, var\(--box-background\)\)/,
  );
});

test("on its fill, the first series is the text on it (never the fill's own color), then the palette", () => {
  const { container } = render(
    <LineChart
      label="Traffic"
      labels={labels}
      series={[series[0]!, { ...series[1]!, color: undefined }]}
      variant="filled"
      color="green"
    />,
  );
  const lines = [...container.querySelectorAll("[data-line]")];
  expect(lines.map((line) => line.getAttribute("data-color"))).toEqual(["inherit", "blue"]);
});

test("on a filled chart too, areas stay their tint and a grid shows where the values reach", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} variant="filled" area />);
  expect(container.querySelector("[data-area]")!.getAttribute("data-variant")).toBe("transparent");
  expect(container.querySelectorAll("[data-grid] line").length).toBeGreaterThan(1);
});

test("the mark part reaches the areas and the lines too, and wins", () => {
  const { container } = render(
    <LineChart label="Traffic" labels={labels} series={series} area mark={{ colorStyle: "black", state: "enabled" }} />,
  );
  for (const mark of [container.querySelector("[data-area]")!, container.querySelector("[data-line]")!]) {
    expect(mark.getAttribute("data-style-color")).toBe("black");
    expect(mark.getAttribute("data-state")).toBe("enabled");
  }
});

test("a line per series through a point on each value, each series in its color", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} />);
  expect(screen.getByRole("img", { name: "Traffic" })).toBeTruthy();
  const lines = [...container.querySelectorAll("[data-line]")];
  expect(lines.map((line) => line.getAttribute("data-color"))).toEqual(["index", "success"]);
  const line = lines[0]!;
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
  // Points are marks: off a fill, transparent in their pressed tint at rest.
  expect(monday!.getAttribute("data-variant")).toBe("transparent");
  expect(monday!.getAttribute("data-state")).toBe("active");
  hover(container, monday!);
  expect(monday!.getAttribute("data-state")).toBe("hover");
  expect(container.querySelector("[data-area]")).toBeNull();
});

test("an area under each line on request; points only while hovered without them", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} area points={false} />);
  const area = container.querySelector("[data-area]")!;
  expect(area.getAttribute("d")!.match(/[MLZ]/g)).toEqual(["M", "L", "L", "L", "L", "Z"]);
  // An area is a mark: transparent, in its series' pressed tint, painted like any mark.
  expect(area.tagName.toLowerCase()).toBe("path");
  expect(area.getAttribute("data-variant")).toBe("transparent");
  expect(area.getAttribute("data-state")).toBe("active");
  expect(area.getAttribute("data-color")).toBe("index");
  expect(area.hasAttribute("data-chart-paint")).toBe(true);
  expect(points(container)[0]!.getAttribute("data-quiet")).toBe("");
});

test("tips name the category and the series; the table holds every value; a legend for several series", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} currency="EUR" />);
  hover(container, points(container)[4]!);
  expect(screen.getByRole("tooltip").textContent).toBe("Tue · Orders: €8.00");
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(screen.getByRole("tooltip").getAttribute("data-opaque-transparency")).toBe("");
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

test("the pointer finds the nearest point, anywhere over the drawing; leaving hides its tip", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} />);
  const tuesday = points(container)[1]!;
  pointTo(container, { x: number(tuesday, "cx") + 20, y: number(tuesday, "cy") + 15 });
  expect(screen.getByRole("tooltip").textContent).toBe("Tue · Visits: 40");
  // A point is a mark only while the pointer is near it: the others follow.
  expect(tuesday.getAttribute("data-state")).toBe("hover");
  leave(container);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("down, the categories run from the top and the values from the left", () => {
  const { container } = render(
    <LineChart label="Traffic" labels={labels} series={series} area direction="top-to-bottom" />,
  );
  const [monday, tuesday] = points(container);
  expect(number(monday!, "cy")).toBeLessThan(number(tuesday!, "cy"));
  expect(number(tuesday!, "cx")).toBeGreaterThan(number(monday!, "cx"));
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(true);
});

test("the frame and each point build on Box", () => {
  buildsOnBox(
    (base) => <LineChart label="Traffic" labels={labels} series={series} {...(base as object)} />,
    (container) => container.querySelector("[data-chart]")!,
    // Its direction is the chart's own: the way its categories run.
    { without: ["direction"] },
  );
  buildsOnBox(
    (base) => <LineChart label="Traffic" labels={labels} series={series} mark={base} />,
    (container) => container.querySelector("[data-chart-item]")!,
    // A point is a circle: it holds nothing, and its color is its series'.
    { without: ["prefix", "suffix", "icon", "color", "glow", "as"] },
  );
});

test("its style: lines in their color, areas in its tint, drawn in only where motion is welcome", () => {
  const sheet = compiledStyle("chart-svg-renderer");
  expect(sheet).toMatch(/stroke: var\(--chart-mark-paint, var\(--box-background\)\)/);
  expect(sheet).toMatch(/\.line \{[^}]*transition:[^}]*stroke/);
  expect(sheet).toMatch(/fill: var\(--chart-mark-paint, var\(--box-background\)\)/);
  expect(sheet).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
});

test("no categories: no line, no area, no point", () => {
  const { container } = render(<LineChart label="Nothing" labels={[]} series={series} area />);
  expect(points(container)).toHaveLength(0);
  expect(container.querySelector("[data-area]")).toBeNull();
});

const variants = (elements: Element[]) => elements.map((element) => element.getAttribute("data-variant"));
const look = (container: HTMLElement) => ({
  points: variants(points(container)),
  lines: variants([...container.querySelectorAll("[data-line]")]),
  areas: variants([...container.querySelectorAll("[data-area]")]),
  swatches: variants([...container.querySelectorAll('[data-legend] [aria-hidden="true"]')]),
});
const three = (variant: string) => Array(3).fill(variant);

test("off a fill, lines rest pale like every mark; hovering a point fills its series: points, line, area, swatch", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} area />);
  expect(look(container)).toEqual({
    points: three("transparent").concat(three("transparent")),
    lines: ["transparent", "transparent"],
    areas: ["transparent", "transparent"],
    swatches: ["transparent", "transparent"],
  });
  expect(container.querySelector("[data-line]")!.getAttribute("data-state")).toBe("active");
  hover(container, points(container)[1]!);
  expect(look(container)).toEqual({
    points: three("filled").concat(three("transparent")),
    lines: ["filled", "transparent"],
    areas: ["filled", "transparent"],
    swatches: ["filled", "transparent"],
  });
  expect(points(container)[1]!.getAttribute("data-state")).toBe("hover");
  expect(points(container)[0]!.getAttribute("data-state")).toBe("active");
});

test("filled, hovering a point turns every other series transparent: its points, line, area and swatch", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} area variant="filled" />);
  expect(look(container)).toEqual({
    points: three("filled").concat(three("filled")),
    lines: ["filled", "filled"],
    areas: ["transparent", "transparent"],
    swatches: ["filled", "filled"],
  });
  hover(container, points(container)[4]!);
  expect(look(container)).toEqual({
    points: three("transparent").concat(three("filled")),
    lines: ["transparent", "filled"],
    areas: ["transparent", "filled"],
    swatches: ["transparent", "filled"],
  });
  expect(container.querySelector("[data-line]")!.getAttribute("data-chart-focus")).toBe("other");
});

test("hovering a legend entry focuses its series", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} variant="filled" />);
  fireEvent.pointerEnter(container.querySelector("[data-legend]")!.children[1]!);
  expect(look(container).points).toEqual(three("transparent").concat(three("filled")));
  expect(look(container).lines).toEqual(["transparent", "filled"]);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("a chart filled only at some widths: its lines rest filled only there, and the focused one fills everywhere", () => {
  const { container } = render(
    <LineChart label="Traffic" labels={labels} series={series} variant={{ base: "outlined", 960: "filled" }} />,
  );
  expect(container.querySelector("[data-line]")!.getAttribute("data-variant")).toBe("transparent");
  expect(container.querySelector("[data-line]")!.getAttribute("data-variant-960")).toBe("filled");
  hover(container, points(container)[4]!);
  const [other, focused] = [...container.querySelectorAll("[data-line]")];
  expect(other!.getAttribute("data-variant")).toBe("transparent");
  expect(focused!.getAttribute("data-variant")).toBe("filled");
});
