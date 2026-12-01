import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { BarChart } from "@sharadox/graphical-user-interface-web-library/bar-chart";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { hover, leave, pointTo } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";
import { items, lookOf } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const labels = ["Jan", "Feb", "Mar"];
const series = [
  { label: "Shop", values: [10, 40, 20] },
  { label: "Online", values: [30, 20] },
];

const bars = (container: HTMLElement) => items(container);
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
      .map((bar) => lookOf(bar).getAttribute("data-color"))
      .slice(0, 2),
  ).toEqual(["inherit", "green"]);
  expect(bars(container).every((bar) => lookOf(bar).getAttribute("data-variant") === "filled")).toBe(true);
});

test("off a fill, bars rest transparent in their pressed tint; only the one hovered or reached fills", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} variant="transparent" />);
  expect(new Set(bars(container).map((bar) => lookOf(bar).getAttribute("data-variant")))).toEqual(
    new Set(["transparent"]),
  );
  expect(new Set(bars(container).map((bar) => lookOf(bar).getAttribute("data-state")))).toEqual(new Set(["active"]));
  hover(container, bars(container)[2]!);
  expect(bars(container).map((bar) => lookOf(bar).getAttribute("data-variant"))).toEqual([
    "transparent",
    "transparent",
    "filled",
    "transparent",
    "transparent",
    "transparent",
  ]);
});

const variants = (elements: Element[]) => elements.map((element) => lookOf(element).getAttribute("data-variant"));
const swatches = (container: HTMLElement) => [...container.querySelectorAll('[data-legend] [aria-hidden="true"]')];
const entries = (container: HTMLElement) => [...container.querySelector("[data-legend]")!.children];

test("filled, hovering a bar turns every other transparent to focus it; leaving fills them all again", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} variant="filled" />);
  hover(container, bars(container)[2]!);
  expect(variants(bars(container))).toEqual(["transparent", "transparent", "filled", ...Array(3).fill("transparent")]);
  expect(lookOf(bars(container)[2]!).getAttribute("data-state")).toBe("hover");
  // Its series' swatch stays filled, the others' turn transparent.
  expect(variants(swatches(container))).toEqual(["filled", "transparent"]);
  leave(container);
  expect(new Set(variants(bars(container)))).toEqual(new Set(["filled"]));
  expect(variants(swatches(container))).toEqual(["filled", "filled"]);
  expect(bars(container).some((bar) => lookOf(bar).hasAttribute("data-chart-focus"))).toBe(false);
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
  hover(container, bars(container)[1]!);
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
  expect(all.map((bar) => lookOf(bar).getAttribute("data-color"))).toEqual([
    "index",
    "blue",
    "index",
    "blue",
    "index",
    "blue",
  ]);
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

test("horizontal: the bars lie from the side the text starts at, down the categories", () => {
  const { container } = render(
    <BarChart label="Sales" labels={labels} series={[series[0]!]} orientation="horizontal" />,
  );
  const [january, february] = bars(container);
  expect(number(january!, "y")).toBeLessThan(number(february!, "y"));
  expect(number(january!, "x")).toBe(number(february!, "x"));
  expect(number(february!, "width") / number(january!, "width")).toBeCloseTo(4);
  expect(january!.getAttribute("data-grow")).toBe("right");
  // Lying from where the text starts: it follows the reading direction.
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(true);
  cleanup();
  const { container: losses } = render(
    <BarChart
      label="Sales"
      labels={["Gain", "Loss"]}
      series={[{ label: "Sales", values: [10, -5] }]}
      orientation="horizontal"
    />,
  );
  const [gain, loss] = bars(losses);
  expect(gain!.getAttribute("data-grow")).toBe("right");
  expect(loss!.getAttribute("data-grow")).toBe("left");
  expect(number(loss!, "x") + number(loss!, "width")).toBeCloseTo(number(gain!, "x"));
});

test("with no direction, the drawing follows the text's: laid out left to right, mirrored whole by its style sheet", () => {
  rightToLeft();
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} />);
  const [january, januaryOnline] = bars(container);
  // The same drawing on the server and in the browser: no flash; the style sheet mirrors it, never its words.
  expect(number(january!, "x")).toBeLessThan(number(januaryOnline!, "x"));
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(true);
  const sheet = compiledStyle("chart-frame");
  expect(sheet).toMatch(/\.plot:dir\(rtl\) \.follows \{[^}]*transform: scale\(-1, 1\)/);
  expect(sheet).toMatch(
    /\.plot:dir\(rtl\) \.follows text \{[^}]*transform-box: fill-box;[^}]*transform: scale\(-1, 1\)/,
  );
  // The pointer finds the mark drawn where it is: mirrored, January's first bar is at the right.
  const right = 480 - (number(january!, "x") + number(january!, "width") / 2);
  pointTo(container, { x: right, y: number(january!, "y") + 1 });
  expect(screen.getByRole("tooltip").textContent).toBe("Jan · Shop: 10");
  // Its tip shows above it, where it is drawn.
  expect(screen.getByRole("tooltip").parentElement!.style.left).toBe(`${right}px`);
  // The arrow pointing the way the categories run (left) goes on.
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowLeft" });
  expect(screen.getByRole("tooltip").textContent).toBe("Jan · Online: 30");
});

test("a direction given is the chart's own, whatever the text's: right to left runs from the right", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} direction="right-to-left" />);
  const [january, januaryOnline, february] = bars(container);
  expect(number(january!, "x")).toBeGreaterThan(number(januaryOnline!, "x"));
  expect(number(januaryOnline!, "x")).toBeGreaterThan(number(february!, "x"));
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(false);
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowLeft" });
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowLeft" });
  expect(screen.getByRole("tooltip").textContent).toBe("Jan · Online: 30");
});

test("down or up, the categories run that way and the bars lie, whatever the orientation", () => {
  const { container, rerender } = render(
    <BarChart label="Sales" labels={labels} series={[series[0]!]} direction="bottom-to-top" />,
  );
  const [january, february] = bars(container);
  expect(number(january!, "y")).toBeGreaterThan(number(february!, "y"));
  expect(january!.getAttribute("data-grow")).toBe("right");
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowUp" });
  fireEvent.keyDown(screen.getByRole("img"), { key: "ArrowUp" });
  expect(screen.getByRole("tooltip").textContent).toBe("Feb: 40");
  rerender(
    <BarChart label="Sales" labels={labels} series={[series[0]!]} direction="top-to-bottom" orientation="vertical" />,
  );
  const [top, below] = bars(container);
  expect(number(top!, "y")).toBeLessThan(number(below!, "y"));
});

test("a direction per breakpoint follows the viewport's width", () => {
  vi.stubGlobal("innerWidth", 1200);
  const { container } = render(
    <BarChart
      label="Sales"
      labels={labels}
      series={[series[0]!]}
      direction={{ base: "left-to-right", 960: "top-to-bottom" }}
    />,
  );
  expect(bars(container)[0]!.getAttribute("data-grow")).toBe("right");
  vi.stubGlobal("innerWidth", 500);
  act(() => window.dispatchEvent(new Event("resize")));
  expect(bars(container)[0]!.getAttribute("data-grow")).toBe("up");
});

test("the bars grow in from their baseline, all together: up across, from the left down or up", () => {
  const { container, rerender } = render(<BarChart label="Sales" labels={labels} series={series} />);
  const marks = () => container.querySelector<SVGElement>("[data-marks]")!;
  const baseline = Number(container.querySelector("[data-baseline]")!.getAttribute("y1"));
  expect(marks().classList).toContain("grow");
  expect(marks().style.getPropertyValue("--chart-grow-origin")).toBe(`0px ${baseline}px`);
  expect(marks().style.getPropertyValue("--grow-scale")).toBe("1 0");
  rerender(<BarChart label="Sales" labels={labels} series={series} direction="top-to-bottom" />);
  const across = Number(container.querySelector("[data-baseline]")!.getAttribute("x1"));
  expect(marks().style.getPropertyValue("--chart-grow-origin")).toBe(`${across}px 0px`);
  expect(marks().style.getPropertyValue("--grow-scale")).toBe("0 1");
});

test("every corner of a bar follows the corner style, its radius never past half its smaller side: never an oval", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} />);
  const bar = bars(container)[0] as SVGElement;
  const half = Math.min(number(bar, "width"), number(bar, "height")) / 2;
  expect(Number.parseFloat(bar.style.getPropertyValue("--chart-mark-half"))).toBeCloseTo(half, 1);
  const sheet = compiledStyle("chart-svg-renderer");
  expect(sheet).toMatch(/\.bar \{[^}]*rx: min\(var\(--corner-radius\), var\(--chart-mark-half\)\);/);
  expect(sheet).toMatch(/\.bar \{[^}]*ry: min\(var\(--corner-radius\), var\(--chart-mark-half\)\);/);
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
  hover(container, bars(container)[1]!);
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
  hover(container, bars(container)[1]!);
  expect(screen.getByRole("tooltip").textContent).toBe("Feb: 40");
});

test("the frame and each bar build on Box", () => {
  buildsOnBox(
    (base) => <BarChart label="Sales" labels={labels} series={series} {...(base as object)} />,
    (container) => container.querySelector("[data-chart]")!,
    // Its direction is the chart's own: the way its categories run.
    { without: ["direction"] },
  );
  buildsOnBox(
    (base) => <BarChart label="Sales" labels={labels} series={series} mark={base} />,
    // Marks drawn alike share their group, which carries their look.
    (container) => container.querySelector("[data-chart-item]")!.closest("[data-chart-group]")!,
    // A bar is a rect: it holds nothing, and its color is its series'.
    { without: ["prefix", "suffix", "icon", "color", "glow", "as"] },
  );
});

test("its style: bars drawn like boxes with the corner style, growing in only where motion is welcome", () => {
  const sheet = compiledStyle("chart-svg-renderer");
  expect(sheet).toMatch(/\.group \{[^}]*fill: var\(--chart-mark-paint, var\(--box-background\)\)/);
  // One animation for every bar, never one per bar (thousands would hold the page): the whole set grows from the
  // baseline, each bar with it.
  const moving = sheet.slice(sheet.indexOf("@media (prefers-reduced-motion: no-preference)"));
  expect(moving).toMatch(/\.grow \{[^}]*transform-origin: var\(--chart-grow-origin\)[^}]*animation: grow/);
  expect(moving).not.toMatch(/\.bar[ [{]/);
  expect(moving).not.toMatch(/\.point[ ,{]/);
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
  hover(container, bars(container)[1]!);
  expect(screen.getByRole("tooltip").hasAttribute("data-background-color")).toBe(false);
  rerender(<BarChart label="Sales" labels={labels} series={series} bubble={{ backgroundColor: "red" }} />);
  hover(container, bars(container)[0]!);
  expect(screen.getByRole("tooltip").getAttribute("data-background-color")).toBe("red");
});
