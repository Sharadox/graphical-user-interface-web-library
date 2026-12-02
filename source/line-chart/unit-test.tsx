import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LineChart } from "@sharadox/graphical-user-interface-web-library/line-chart";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { hover, leave, pointTo } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";
import { items, lookOf } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const labels = ["Mon", "Tue", "Wed"];
const series = [
  { label: "Visits", values: [10, 40, 20] },
  { label: "Orders", values: [5, 8, 12], color: "success" },
];

const points = (container: HTMLElement) => items(container);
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
          lookOf(element).getAttribute("data-color") === "rainbow" && name === "--current-color-gradient"
            ? gradient
            : "",
      }) as unknown as CSSStyleDeclaration,
  );
  const { container } = render(
    <LineChart label="Traffic" labels={labels} series={[{ ...series[0]!, color: "rainbow" }, series[1]!]} />,
  );
  const [rainbow, plain] = [...container.querySelectorAll<SVGElement>("[data-line]")];
  expect((lookOf(rainbow!) as SVGElement).style.getPropertyValue("--chart-mark-paint")).toMatch(/^url\(#[\w-]+\)$/);
  expect((lookOf(plain!) as SVGElement).style.getPropertyValue("--chart-mark-paint")).toBe("");
  // Its points read the box's own paint first, else the color's.
  expect(lookOf(points(container)[0]!).getAttribute("style")).toMatch(/--chart-mark-paint: url\(#[\w-]+\)/);
  expect(compiledStyle("chart-svg-renderer")).toMatch(
    /\.lines \{[^}]*stroke: var\(--chart-mark-paint, var\(--box-background\)\)/,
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
  expect(lines.map((line) => lookOf(line).getAttribute("data-color"))).toEqual(["inherit", "blue"]);
});

test("on a filled chart too, areas stay their tint and a grid shows where the values reach", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} variant="filled" area />);
  expect(lookOf(container.querySelector("[data-area]")!).getAttribute("data-variant")).toBe("transparent");
  expect(container.querySelectorAll("[data-grid] line").length).toBeGreaterThan(1);
});

test("the mark part reaches the areas and the lines too, and wins", () => {
  const { container } = render(
    <LineChart label="Traffic" labels={labels} series={series} area mark={{ colorStyle: "black", state: "enabled" }} />,
  );
  for (const mark of [container.querySelector("[data-area]")!, container.querySelector("[data-line]")!]) {
    expect(lookOf(mark).getAttribute("data-style-color")).toBe("black");
    expect(lookOf(mark).getAttribute("data-state")).toBe("enabled");
  }
});

test("a line per series through a point on each value, each series in its color", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} />);
  expect(screen.getByRole("img", { name: "Traffic" })).toBeTruthy();
  const lines = [...container.querySelectorAll("[data-line]")];
  expect(lines.map((line) => lookOf(line).getAttribute("data-color"))).toEqual(["index", "success"]);
  const line = lines[0]!;
  expect(line.getAttribute("pathLength")).toBe("1");
  expect(line.getAttribute("d")!.match(/[ML]/g)).toEqual(["M", "L", "L"]);
  // Series by series, category by category.
  const all = points(container);
  expect(all).toHaveLength(6);
  expect(all.map((point) => point.tagName.toLowerCase())).toEqual(Array(6).fill("circle"));
  expect(all.map((point) => lookOf(point).getAttribute("data-color"))).toEqual([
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
  expect(lookOf(monday!).getAttribute("data-variant")).toBe("transparent");
  expect(lookOf(monday!).getAttribute("data-state")).toBe("active");
  hover(container, monday!);
  expect(lookOf(monday!).getAttribute("data-state")).toBe("hover");
  expect(container.querySelector("[data-area]")).toBeNull();
});

test("an area under each line on request; points only while hovered with `never`", () => {
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} area points="never" />);
  const area = container.querySelector("[data-area]")!;
  expect(area.getAttribute("d")!.match(/[MLZ]/g)).toEqual(["M", "L", "L", "L", "L", "Z"]);
  // An area is a mark: transparent, in its series' pressed tint, painted like any mark.
  expect(area.tagName.toLowerCase()).toBe("path");
  expect(lookOf(area).getAttribute("data-variant")).toBe("transparent");
  expect(lookOf(area).getAttribute("data-state")).toBe("active");
  expect(lookOf(area).getAttribute("data-color")).toBe("index");
  expect(lookOf(area).hasAttribute("data-chart-paint")).toBe(true);
  // Quiet points: none at rest; the one the pointer finds, drawn over everything.
  expect(points(container)).toHaveLength(0);
  pointTo(container, { x: 100, y: 100 });
  expect(container.querySelectorAll("[data-chart-overlay-item]")).toHaveLength(1);
});

const days = Array.from({ length: 300 }, (_, day) => `Day ${day + 1}`);
const crowded = [{ label: "Visits", values: days.map((_, day) => day % 7) }];

test("crowded points (neighbors closer than a dot's size) hide their dots; the one hovered or reached still shows", () => {
  const { container } = render(<LineChart label="Traffic" labels={days} series={crowded} />);
  expect(points(container)).toHaveLength(0);
  fireEvent.keyDown(screen.getByRole("img"), { key: "End" });
  expect(container.querySelectorAll("[data-chart-overlay-item]")).toHaveLength(1);
  expect(screen.getByRole("tooltip").textContent).toBe("Day 300: 5");
  pointTo(container, { x: 240, y: 100 });
  expect(container.querySelectorAll("[data-chart-overlay-item]")).toHaveLength(1);
});

test("points `always` draws every dot however crowded; with room, `automatic` (the default) draws them all", () => {
  const { container, rerender } = render(<LineChart label="Traffic" labels={days} series={crowded} points="always" />);
  expect(points(container)).toHaveLength(300);
  rerender(<LineChart label="Traffic" labels={labels} series={series} />);
  expect(points(container)).toHaveLength(6);
});

test("right to left (the text's, or given), the values' axis sits at the right", () => {
  const values = (container: HTMLElement) =>
    [...container.querySelectorAll("[data-axis] text")].filter((text) => /^\d+$/.test(text.textContent!));
  // Given: laid out with the values' words at the right of the plot.
  const { container, unmount } = render(
    <LineChart label="Traffic" labels={labels} series={series} direction="right-to-left" />,
  );
  const right = Number(container.querySelector("[data-baseline]")!.getAttribute("x2"));
  expect(values(container).every((text) => Number(text.getAttribute("x")) > right)).toBe(true);
  unmount();
  // Following right-to-left text: laid out left to right (the values' words at the left), then mirrored whole by the
  // style sheet, which puts them at the right; its words never read mirrored.
  vi.stubGlobal(
    "getComputedStyle",
    () => ({ direction: "rtl", fontSize: "14px", getPropertyValue: () => "" }) as unknown as CSSStyleDeclaration,
  );
  const following = render(<LineChart label="Traffic" labels={labels} series={series} />).container;
  const left = Number(following.querySelector("[data-baseline]")!.getAttribute("x1"));
  expect(values(following).every((text) => Number(text.getAttribute("x")) < left)).toBe(true);
  expect(following.querySelector("[data-flow]")!.classList).toContain("follows");
  expect(compiledStyle("chart-frame")).toMatch(/\.plot:dir\(rtl\) \.follows \{[^}]*transform: scale\(-1, 1\)/);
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
  expect(lookOf(tuesday).getAttribute("data-state")).toBe("hover");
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
    // Marks drawn alike share their group, which carries their look.
    (container) => container.querySelector("[data-chart-item]")!.closest("[data-chart-group]")!,
    // A point is a circle: it holds nothing, and its color is its series'.
    { without: ["prefix", "suffix", "icon", "color", "glow", "as"] },
  );
});

test("its style: lines in their color, areas in its tint, drawn in only where motion is welcome", () => {
  const sheet = compiledStyle("chart-svg-renderer");
  expect(sheet).toMatch(/stroke: var\(--chart-mark-paint, var\(--box-background\)\)/);
  expect(sheet).toMatch(/\.group \{[^}]*transition:[^}]*stroke/);
  expect(sheet).toMatch(/fill: var\(--chart-mark-paint, var\(--box-background\)\)/);
  // Points and areas fade in by their groups, never one by one; each line draws itself in.
  const moving = sheet.slice(sheet.indexOf("@media (prefers-reduced-motion: no-preference)"));
  expect(moving).toMatch(/\.fades \{[^}]*animation: fade/);
  expect(moving).toMatch(/\.line \{[^}]*animation: draw/);
  const { container } = render(<LineChart label="Traffic" labels={labels} series={series} area />);
  const fading = [...container.querySelectorAll("[data-chart-group]")].filter((group) =>
    group.classList.contains("fades"),
  );
  expect(fading.map((group) => group.firstElementChild!.tagName.toLowerCase())).toEqual([
    "path",
    "circle",
    "path",
    "circle",
  ]);
});

test("no categories: no line, no area, no point", () => {
  const { container } = render(<LineChart label="Nothing" labels={[]} series={series} area />);
  expect(points(container)).toHaveLength(0);
  expect(container.querySelector("[data-area]")).toBeNull();
});

const variants = (elements: Element[]) => elements.map((element) => lookOf(element).getAttribute("data-variant"));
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
  expect(lookOf(container.querySelector("[data-line]")!).getAttribute("data-state")).toBe("active");
  hover(container, points(container)[1]!);
  expect(look(container)).toEqual({
    points: three("filled").concat(three("transparent")),
    lines: ["filled", "transparent"],
    areas: ["filled", "transparent"],
    swatches: ["filled", "transparent"],
  });
  expect(lookOf(points(container)[1]!).getAttribute("data-state")).toBe("hover");
  expect(lookOf(points(container)[0]!).getAttribute("data-state")).toBe("active");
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
  expect(lookOf(container.querySelector("[data-line]")!).getAttribute("data-chart-focus")).toBe("other");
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
  expect(lookOf(container.querySelector("[data-line]")!).getAttribute("data-variant")).toBe("transparent");
  expect(lookOf(container.querySelector("[data-line]")!).getAttribute("data-variant-960")).toBe("filled");
  hover(container, points(container)[4]!);
  const [other, focused] = [...container.querySelectorAll("[data-line]")];
  expect(lookOf(other!).getAttribute("data-variant")).toBe("transparent");
  expect(lookOf(focused!).getAttribute("data-variant")).toBe("filled");
});
