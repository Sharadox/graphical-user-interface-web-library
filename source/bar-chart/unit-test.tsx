import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { BarChart } from "@sharadox/graphical-user-interface-web-library/bar-chart";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const labels = ["Jan", "Feb", "Mar"];
const series = [
  { label: "Shop", values: [10, 40, 20] },
  { label: "Online", values: [30, 20] },
];

const bars = (container: HTMLElement) => [...container.querySelectorAll("[data-chart-item]")];
const number = (element: Element, name: string) => Number(element.getAttribute(name));

/** Draws right to left. */
const rightToLeft = () =>
  vi.stubGlobal(
    "getComputedStyle",
    () => ({ direction: "rtl", fontSize: "14px", getPropertyValue: () => "" }) as unknown as CSSStyleDeclaration,
  );

test("on its fill, the first series is the text on it (never the fill's own color), then the palette", () => {
  const { container } = render(
    <BarChart label="Sales" labels={labels} series={series} variant="filled" color="blue" />,
  );
  expect(
    bars(container)
      .map((bar) => bar.getAttribute("data-color"))
      .slice(0, 2),
  ).toEqual(["inherit", "green"]);
  expect(bars(container).every((bar) => bar.getAttribute("data-variant") === "filled")).toBe(true);
});

test("off a fill, bars rest transparent in their pressed tint; only the one hovered or reached fills", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} variant="transparent" />);
  expect(new Set(bars(container).map((bar) => bar.getAttribute("data-variant")))).toEqual(new Set(["transparent"]));
  expect(new Set(bars(container).map((bar) => bar.getAttribute("data-state")))).toEqual(new Set(["active"]));
  fireEvent.pointerEnter(bars(container)[2]!);
  expect(bars(container).map((bar) => bar.getAttribute("data-variant"))).toEqual([
    "transparent",
    "transparent",
    "filled",
    "transparent",
    "transparent",
    "transparent",
  ]);
});

const variants = (elements: Element[]) => elements.map((element) => element.getAttribute("data-variant"));
const swatches = (container: HTMLElement) => [...container.querySelectorAll('[data-legend] [aria-hidden="true"]')];
const entries = (container: HTMLElement) => [...container.querySelector("[data-legend]")!.children];

test("filled, hovering a bar turns every other transparent to focus it; leaving fills them all again", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} variant="filled" />);
  fireEvent.pointerEnter(bars(container)[2]!);
  expect(variants(bars(container))).toEqual(["transparent", "transparent", "filled", ...Array(3).fill("transparent")]);
  expect(bars(container)[2]!.getAttribute("data-state")).toBe("hover");
  // Its series' swatch stays filled, the others' turn transparent.
  expect(variants(swatches(container))).toEqual(["filled", "transparent"]);
  fireEvent.pointerLeave(bars(container)[2]!);
  expect(new Set(variants(bars(container)))).toEqual(new Set(["filled"]));
  expect(variants(swatches(container))).toEqual(["filled", "filled"]);
  expect(bars(container).some((bar) => bar.hasAttribute("data-chart-focus"))).toBe(false);
});

test("the keyboard focuses a bar as the pointer does", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} variant="filled" />);
  fireEvent.focus(screen.getByRole("img"));
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowRight" });
  expect(variants(bars(container))).toEqual(["transparent", "filled", ...Array(4).fill("transparent")]);
});

test("off a fill, swatches rest in their pressed tint; the focused series' fills", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} />);
  expect(variants(swatches(container))).toEqual(["transparent", "transparent"]);
  expect(swatches(container)[0]!.getAttribute("data-state")).toBe("active");
  fireEvent.pointerEnter(bars(container)[1]!);
  expect(variants(swatches(container))).toEqual(["transparent", "filled"]);
});

test("hovering a legend entry focuses its series: every bar of it, and its swatch", () => {
  const { container, rerender } = render(<BarChart label="Sales" labels={labels} series={series} />);
  fireEvent.pointerEnter(entries(container)[1]!);
  expect(variants(bars(container))).toEqual([
    "transparent",
    "filled",
    "transparent",
    "filled",
    "transparent",
    "filled",
  ]);
  expect(variants(swatches(container))).toEqual(["transparent", "filled"]);
  // No tip: no single value is pointed at.
  expect(screen.queryByRole("tooltip")).toBeNull();
  rerender(<BarChart label="Sales" labels={labels} series={series} variant="filled" />);
  expect(variants(bars(container))).toEqual([
    "transparent",
    "filled",
    "transparent",
    "filled",
    "transparent",
    "filled",
  ]);
  expect(variants(swatches(container))).toEqual(["transparent", "filled"]);
  fireEvent.pointerLeave(entries(container)[1]!);
  expect(new Set(variants(bars(container)))).toEqual(new Set(["filled"]));
});

test("an entry's own pointer handlers run too", () => {
  const enter = vi.fn();
  const { container } = render(
    <BarChart label="Sales" labels={labels} series={series} legendItem={{ onPointerEnter: enter }} />,
  );
  fireEvent.pointerEnter(entries(container)[0]!);
  expect(enter).toHaveBeenCalledOnce();
  expect(variants(bars(container)).slice(0, 2)).toEqual(["filled", "transparent"]);
});

test("a bar per category and series, standing up, each series in its color, its height its value's", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} />);
  expect(screen.getByRole("img", { name: "Sales" })).toBeTruthy();
  const all = bars(container);
  expect(all).toHaveLength(6);
  expect(all.map((bar) => bar.tagName.toLowerCase())).toEqual(Array(6).fill("rect"));
  // Category by category, series by series.
  expect(all.map((bar) => bar.getAttribute("data-color"))).toEqual(["index", "blue", "index", "blue", "index", "blue"]);
  const [january, januaryOnline, february] = all;
  // Grouped: side by side, the first series first.
  expect(number(january!, "x")).toBeLessThan(number(januaryOnline!, "x"));
  expect(number(januaryOnline!, "x")).toBeLessThan(number(february!, "x"));
  // On one baseline, as tall as their values.
  const bottom = (bar: Element) => number(bar, "y") + number(bar, "height");
  expect(bottom(january!)).toBeCloseTo(bottom(february!));
  expect(number(february!, "height") / number(january!, "height")).toBeCloseTo(4);
  expect(all[0]!.getAttribute("data-grow")).toBe("up");
  // A missing value is nothing.
  expect(number(all[5]!, "height")).toBe(0);
});

test("stacked: each category's series one on another", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} stacked />);
  const [shop, online] = bars(container);
  expect(number(shop!, "x")).toBe(number(online!, "x"));
  expect(number(online!, "y") + number(online!, "height")).toBeCloseTo(number(shop!, "y"));
  expect(number(online!, "height") / number(shop!, "height")).toBeCloseTo(3);
});

test("negative values reach below the baseline, stacked too", () => {
  const { container, rerender } = render(
    <BarChart label="Profit" labels={["Q1", "Q2"]} series={[{ label: "Profit", values: [20, -10] }]} />,
  );
  const [up, down] = bars(container);
  expect(down!.getAttribute("data-grow")).toBe("down");
  expect(number(down!, "y")).toBeCloseTo(number(up!, "y") + number(up!, "height"));
  rerender(
    <BarChart
      label="Profit"
      labels={["Q1"]}
      stacked
      series={[
        { label: "A", values: [-10] },
        { label: "B", values: [-20] },
      ]}
    />,
  );
  const [first, second] = bars(container);
  expect(number(second!, "y")).toBeCloseTo(number(first!, "y") + number(first!, "height"));
});

test("horizontal: the bars lie from the side the text starts at, the right right to left", () => {
  const { container } = render(
    <BarChart label="Sales" labels={labels} series={[series[0]!]} orientation="horizontal" />,
  );
  const [january, february] = bars(container);
  expect(number(january!, "y")).toBeLessThan(number(february!, "y"));
  expect(number(january!, "x")).toBe(number(february!, "x"));
  expect(number(february!, "width") / number(january!, "width")).toBeCloseTo(4);
  expect(january!.getAttribute("data-grow")).toBe("right");
  cleanup();
  rightToLeft();
  const { container: turned } = render(
    <BarChart
      label="Sales"
      labels={["Gain", "Loss"]}
      series={[{ label: "Sales", values: [10, -5] }]}
      orientation="horizontal"
    />,
  );
  const [gain, loss] = bars(turned);
  expect(gain!.getAttribute("data-grow")).toBe("left");
  expect(loss!.getAttribute("data-grow")).toBe("right");
  expect(number(gain!, "x") + number(gain!, "width")).toBeCloseTo(number(loss!, "x"));
});

test("right to left, upright bars run from the right", () => {
  rightToLeft();
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} />);
  const [january, januaryOnline, february] = bars(container);
  expect(number(january!, "x")).toBeGreaterThan(number(januaryOnline!, "x"));
  expect(number(januaryOnline!, "x")).toBeGreaterThan(number(february!, "x"));
});

test("axes with the categories and round values in the chart's format, and a grid; either can go", () => {
  const { container, rerender } = render(
    <BarChart label="Sales" labels={labels} series={series} currency="EUR" fractionDigits={0} />,
  );
  const words = () => [...container.querySelectorAll("[data-axis] text")].map((text) => text.textContent);
  expect(words()).toEqual(["€0", "€10", "€20", "€30", "€40", "Jan", "Feb", "Mar"]);
  expect(container.querySelectorAll("[data-grid] line")).toHaveLength(5);
  expect(container.querySelector("[data-baseline]")).not.toBeNull();
  rerender(<BarChart label="Sales" labels={labels} series={series} axes={false} grid={false} />);
  expect(container.querySelector("[data-axis]")).toBeNull();
  expect(container.querySelector("[data-grid]")).toBeNull();
});

test("a legend where there is more than one series, unless turned off", () => {
  const { container, rerender } = render(<BarChart label="Sales" labels={labels} series={series} />);
  expect([...container.querySelector("[data-legend]")!.children].map((entry) => entry.textContent)).toEqual([
    "Shop",
    "Online",
  ]);
  rerender(<BarChart label="Sales" labels={labels} series={[series[0]!]} />);
  expect(container.querySelector("[data-legend]")).toBeNull();
  rerender(<BarChart label="Sales" labels={labels} series={[series[0]!]} legend />);
  expect(container.querySelector("[data-legend]")).not.toBeNull();
});

test("tips name the category and the series; the table holds every value", () => {
  const { container, rerender } = render(<BarChart label="Sales" labels={labels} series={series} unit="kilogram" />);
  fireEvent.pointerEnter(bars(container)[1]!);
  expect(screen.getByRole("tooltip").textContent).toBe("Jan · Online: 30 kg");
  expect([...container.querySelectorAll("tr")].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual(
    [
      ["", "Shop", "Online"],
      ["Jan", "10 kg", "30 kg"],
      ["Feb", "40 kg", "20 kg"],
      ["Mar", "20 kg", "0 kg"],
    ],
  );
  rerender(<BarChart label="Sales" labels={labels} series={[series[0]!]} />);
  fireEvent.pointerEnter(bars(container)[1]!);
  expect(screen.getByRole("tooltip").textContent).toBe("Feb: 40");
});

test("the frame and each bar build on Box", () => {
  buildsOnBox(
    (base) => <BarChart label="Sales" labels={labels} series={series} {...(base as object)} />,
    (container) => container.querySelector("[data-chart]")!,
  );
  buildsOnBox(
    (base) => <BarChart label="Sales" labels={labels} series={series} mark={base} />,
    (container) => container.querySelector("[data-chart-item]")!,
    // A bar is a rect: it holds nothing, and its color is its series'.
    { without: ["prefix", "suffix", "icon", "color", "glow", "as"] },
  );
});

test("its style: bars drawn like boxes with the corner style, growing in only where motion is welcome", () => {
  const sheet = compiledStyle("bar-chart");
  expect(sheet).toMatch(/fill: var\(--chart-mark-paint, var\(--box-background\)\)/);
  expect(sheet).toMatch(/rx: var\(--corner-radius\)/);
  expect(sheet).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
});

test("no categories, no bars: just the axes", () => {
  const { container } = render(<BarChart label="Nothing" labels={[]} series={[]} />);
  expect(bars(container)).toHaveLength(0);
  expect(container.querySelector("[data-baseline]")).not.toBeNull();
});

test("filled, a tip's bubble fills in its own color, ignoring a background color passed; outlined, it takes it", () => {
  const { container, rerender } = render(
    <BarChart
      label="Sales"
      labels={labels}
      series={series}
      bubble={{ variant: "filled", backgroundColor: "background" }}
    />,
  );
  fireEvent.pointerEnter(bars(container)[1]!);
  expect(screen.getByRole("tooltip").hasAttribute("data-background-color")).toBe(false);
  rerender(<BarChart label="Sales" labels={labels} series={series} bubble={{ backgroundColor: "red" }} />);
  fireEvent.pointerEnter(bars(container)[0]!);
  expect(screen.getByRole("tooltip").getAttribute("data-background-color")).toBe("red");
});
