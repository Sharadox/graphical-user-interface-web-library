import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PieChart } from "@sharadox/graphical-user-interface-web-library/pie-chart";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { leave, pointTo } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";
import { items, lookOf } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const data = [
  { label: "Rent", value: 50 },
  { label: "Food", value: 30 },
  { label: "Fun", value: 20, color: "brand" },
];

const slices = (container: HTMLElement) => items(container);

/** The shares of `data` before each slice, and each one's. */
const SHARES = [0, 0.5, 0.8, 1];

/** Points the pointer into a slice of `data` on a drawing of the size before it is measured (480 by 256). */
const hoverSlice = (container: HTMLElement, index: number, turn = 1) => {
  const angle = turn * Math.PI * (SHARES[index]! + SHARES[index + 1]!);
  pointTo(container, { x: 240 + 60 * Math.sin(angle), y: 128 - 60 * Math.cos(angle) });
};

test("a figure whose drawing is an image named by its label and described, one slice per positive value", () => {
  const { container } = render(
    <PieChart label="Spending" description="Where the money went." data={[...data, { label: "Nothing", value: 0 }]} />,
  );
  const drawing = screen.getByRole("img", { name: "Spending" });
  expect(drawing.tagName.toLowerCase()).toBe("svg");
  expect(drawing.querySelector("desc")!.textContent).toBe("Where the money went.");
  expect(drawing.getAttribute("aria-describedby")).toBe(drawing.querySelector("desc")!.id);
  const figure = container.querySelector("[data-chart]")!;
  expect(figure.tagName).toBe("FIGURE");
  expect(figure.getAttribute("data-variant")).toBe("outlined");
  expect(figure.getAttribute("data-color")).toBe("index");
  expect(figure.getAttribute("data-size")).toBe("medium");
  expect(slices(container)).toHaveLength(3);
  expect(slices(container).map((slice) => slice.tagName.toLowerCase())).toEqual(["path", "path", "path"]);
  // Colors in the palette's order from the piece's own, unless a slice has its own.
  expect(slices(container).map((slice) => lookOf(slice).getAttribute("data-color"))).toEqual([
    "index",
    "blue",
    "brand",
  ]);
  // Off a fill, each slice rests transparent in its color's pressed tint.
  expect(lookOf(slices(container)[0]!).getAttribute("data-variant")).toBe("transparent");
  expect(lookOf(slices(container)[0]!).getAttribute("data-state")).toBe("active");
  expect(lookOf(slices(container)[0]!).hasAttribute("data-pressable")).toBe(false);
});

test("the numbers as a table for screen readers: each slice's value and share", () => {
  const { container } = render(<PieChart label="Spending" data={data} currency="EUR" />);
  const table = container.querySelector("table")!;
  expect(table.querySelector("caption")!.textContent).toBe("Spending");
  expect([...table.querySelectorAll("tr")].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
    ["", "", ""],
    ["Rent", "€50.00", "50%"],
    ["Food", "€30.00", "30%"],
    ["Fun", "€20.00", "20%"],
  ]);
  cleanup();
  // Nothing at all: no slice, every share none.
  const { container: empty } = render(<PieChart label="Nothing" data={[{ label: "Rent", value: 0 }]} />);
  expect(slices(empty)).toHaveLength(0);
  expect(empty.querySelector("tbody td:last-child")!.textContent).toBe("0%");
});

const RAINBOW = "linear-gradient(90deg, rgb(220 38 38 / 100%), rgb(202 138 4 / 100%), rgb(37 99 235 / 100%))";

test("a gradient color paints its slices with its gradient (an SVG gradient from its computed stops)", () => {
  vi.stubGlobal(
    "getComputedStyle",
    (element: Element) =>
      ({
        direction: "ltr",
        fontSize: "14px",
        getPropertyValue: (name: string) =>
          lookOf(element).getAttribute("data-color") === "rainbow" &&
          ["--current-color-gradient", "--box-background-image"].includes(name)
            ? RAINBOW
            : "",
      }) as unknown as CSSStyleDeclaration,
  );
  const { container } = render(
    <PieChart label="Spending" data={[{ label: "Rent", value: 50, color: "rainbow" }, ...data.slice(1)]} />,
  );
  const [rainbow, plain] = slices(container);
  const paint = (lookOf(rainbow!) as SVGElement).style.getPropertyValue("--chart-mark-paint");
  expect(paint).toMatch(/^url\(#[\w-]+\)$/);
  const gradient = container.querySelector(`linearGradient${paint.slice(4, -1)}`)!;
  expect(gradient.getAttribute("gradientUnits")).toBe("userSpaceOnUse");
  expect([...gradient.querySelectorAll("stop")].map((stop) => stop.getAttribute("offset"))).toEqual(["0", "0.5", "1"]);
  expect(gradient.querySelector("stop")!.getAttribute("stop-color")).toBe("rgb(220 38 38 / 100%)");
  expect((lookOf(plain!) as SVGElement).style.getPropertyValue("--chart-mark-paint")).toBe("");
  expect(container.querySelectorAll("linearGradient")).toHaveLength(1);
  expect(compiledStyle("chart-svg-renderer")).toMatch(
    /\.group \{[^}]*fill: var\(--chart-mark-paint, var\(--box-background\)\)/,
  );
});

test("its table is heard, not seen, even in a gradient color (whose text paint would draw any words inside it)", () => {
  for (const name of ["chart-frame", "copy-button", "countdown", "field", "file-drop", "table"])
    expect(compiledStyle(name)).toMatch(/\{[^}]*clip-path: inset\(50%\);[^}]*contain: strict/);
});

test("on its fill, the first slice (and its swatch) is the text on it, never the fill's own color", () => {
  const { container } = render(<PieChart label="Spending" data={data} variant="filled" color="red" />);
  expect(slices(container).map((slice) => lookOf(slice).getAttribute("data-color"))).toEqual([
    "inherit",
    "blue",
    "brand",
  ]);
  // On a filled chart every slice is filled, hovered or not.
  expect(slices(container).map((slice) => lookOf(slice).getAttribute("data-variant"))).toEqual([
    "filled",
    "filled",
    "filled",
  ]);
  hoverSlice(container, 0);
  expect(lookOf(slices(container)[0]!).getAttribute("data-variant")).toBe("filled");
  const swatches = [...container.querySelectorAll('[data-legend] [aria-hidden="true"]')];
  expect(swatches.map((swatch) => swatch.getAttribute("data-color"))).toEqual(["inherit", "blue", "brand"]);
  // The legend is drawn on the fill: its words, and an inheriting swatch, take the text on it.
  const legend = container.querySelector("[data-legend]")!;
  expect(legend.getAttribute("data-color")).toBe("inherit");
  expect(legend.firstElementChild!.getAttribute("data-color")).toBe("inherit");
});

test("a legend below with each slice, unless turned off; anywhere around the drawing", () => {
  const { container, rerender } = render(<PieChart label="Spending" data={data} color="red" />);
  const legend = () => container.querySelector("[data-legend]");
  expect(legend()!.tagName).toBe("UL");
  expect([...legend()!.children].map((entry) => entry.textContent)).toEqual(["Rent", "Food", "Fun"]);
  const swatches = [...legend()!.querySelectorAll('[aria-hidden="true"]')];
  expect(swatches.map((swatch) => swatch.getAttribute("data-color"))).toEqual(["red", "blue", "brand"]);
  // Off a fill, a swatch rests like its slice: transparent in its pressed tint.
  expect(swatches[0]!.getAttribute("data-variant")).toBe("transparent");
  expect(container.querySelector("[data-chart]")!.lastElementChild!.tagName).toBe("TABLE");
  expect(legend()!.previousElementSibling!.hasAttribute("data-plot")).toBe(true);
  rerender(<PieChart label="Spending" data={data} legendPosition="start" />);
  expect(legend()!.nextElementSibling!.hasAttribute("data-plot")).toBe(true);
  expect(container.querySelector("[data-chart]")!.getAttribute("data-direction")).toBe("left-to-right");
  // Beside it: a column of entries in the middle, going under the drawing (or over it) once there is no room beside.
  expect(container.querySelector("[data-chart]")!.getAttribute("data-wrap")).toBe("wrap");
  expect(legend()!.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(legend()!.getAttribute("data-justify")).toBe("center");
  expect(legend()!.getAttribute("data-align")).toBe("start");
  // The drawing keeps at least four times the size's height beside it, all the room left under it.
  expect(compiledStyle("chart-frame")).toMatch(
    /\.beside > \.plot \{[^}]*flex: 1 1 calc\(4 \* var\(--current-minimum-size\)\);[^}]*min-inline-size: min\(100%, 4 \* var\(--current-minimum-size\)\)/,
  );
  rerender(<PieChart label="Spending" data={data} />);
  expect(container.querySelector("[data-chart]")!.hasAttribute("data-wrap")).toBe(false);
  expect(legend()!.getAttribute("data-direction")).toBe("left-to-right");
  rerender(<PieChart label="Spending" data={data} legend={false} />);
  expect(legend()).toBeNull();
});

test("a donut has a hole: each slice runs back along an inner arc", () => {
  const { container, rerender } = render(<PieChart label="Spending" data={data} />);
  const arcs = () => (slices(container)[0]!.getAttribute("d")!.match(/A/g) ?? []).length;
  expect(arcs()).toBe(1);
  rerender(<PieChart label="Spending" data={data} donut />);
  expect(arcs()).toBe(2);
  rerender(<PieChart label="Spending" data={data} innerRadius={0.3} />);
  expect(arcs()).toBe(2);
});

test("a single slice is a whole circle (a ring for a donut)", () => {
  const { container, rerender } = render(<PieChart label="All" data={[{ label: "All", value: 5 }]} />);
  expect(slices(container)[0]!.getAttribute("d")!.match(/A/g)).toHaveLength(2);
  rerender(<PieChart label="All" data={[{ label: "All", value: 5 }]} donut />);
  expect(slices(container)[0]!.getAttribute("d")!.match(/A/g)).toHaveLength(4);
  expect(slices(container)[0]!.getAttribute("fill-rule")).toBe("evenodd");
});

test("clockwise from the top, or the other way right to left", () => {
  const { container } = render(<PieChart label="Spending" data={data} />);
  // Sweep flag 1: clockwise.
  expect(slices(container)[0]!.getAttribute("d")).toMatch(/A [\d.]+ [\d.]+ 0 0 1 /);
});

test("hovering a slice shows its value and share in a tip above it, and follows the hover state", () => {
  const { container } = render(<PieChart label="Spending" data={data} unit="kilogram" />);
  hoverSlice(container, 1);
  const tip = screen.getByRole("tooltip");
  expect(tip.textContent).toBe("Food: 30 kg (30%)");
  expect(tip.getAttribute("popover")).toBe("manual");
  expect(tip.getAttribute("data-state")).toBe("active");
  expect(tip.getAttribute("data-variant")).toBe("outlined");
  expect(tip.getAttribute("data-background-color")).toBe("background");
  expect(lookOf(slices(container)[1]!).getAttribute("data-state")).toBe("hover");
  // Only the slice hovered fills.
  expect(slices(container).map((slice) => lookOf(slice).getAttribute("data-variant"))).toEqual([
    "transparent",
    "filled",
    "transparent",
  ]);
  leave(container);
  expect(lookOf(slices(container)[1]!).getAttribute("data-variant")).toBe("transparent");
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("the keyboard reaches every slice: the arrows, Home and End; Escape and leaving hide the tip", () => {
  render(<PieChart label="Spending" data={data} />);
  const drawing = screen.getByRole("img");
  expect(drawing.getAttribute("tabindex")).toBe("0");
  fireEvent.keyDown(document.body, { key: "Tab" });
  act(() => drawing.focus());
  expect(screen.getByRole("tooltip").textContent).toBe("Rent: 50 (50%)");
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  expect(screen.getByRole("tooltip").textContent).toBe("Food: 30 (30%)");
  fireEvent.keyDown(drawing, { key: "ArrowDown" });
  fireEvent.keyDown(drawing, { key: "ArrowDown" });
  expect(screen.getByRole("tooltip").textContent).toBe("Fun: 20 (20%)");
  fireEvent.keyDown(drawing, { key: "ArrowUp" });
  fireEvent.keyDown(drawing, { key: "ArrowLeft" });
  fireEvent.keyDown(drawing, { key: "ArrowLeft" });
  expect(screen.getByRole("tooltip").textContent).toBe("Rent: 50 (50%)");
  fireEvent.keyDown(drawing, { key: "End" });
  expect(screen.getByRole("tooltip").textContent).toBe("Fun: 20 (20%)");
  fireEvent.keyDown(drawing, { key: "Home" });
  expect(screen.getByRole("tooltip").textContent).toBe("Rent: 50 (50%)");
  fireEvent.keyDown(drawing, { key: "Enter" });
  fireEvent.keyDown(drawing, { key: "Escape" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  // From nothing, the next is the first.
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  expect(screen.getByRole("tooltip").textContent).toBe("Rent: 50 (50%)");
  act(() => drawing.blur());
  expect(screen.queryByRole("tooltip")).toBeNull();
  // A pointer's focus shows nothing by itself.
  fireEvent.pointerDown(drawing);
  act(() => drawing.focus());
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("right to left, the arrows follow what they point at, and the slices run counterclockwise", () => {
  vi.stubGlobal(
    "getComputedStyle",
    () => ({ direction: "rtl", fontSize: "", getPropertyValue: () => "" }) as unknown as CSSStyleDeclaration,
  );
  const { container, rerender } = render(<PieChart label="Spending" data={data} />);
  // Following the text: drawn clockwise, the style sheet mirrors it; the pointer finds what is drawn where it is.
  expect(slices(container)[0]!.getAttribute("d")).toMatch(/A [\d.]+ [\d.]+ 0 0 1 /);
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(true);
  hoverSlice(container, 1, -1);
  expect(screen.getByRole("tooltip").textContent).toBe("Food: 30 (30%)");
  leave(container);
  // Given, its own: counterclockwise, not mirrored; down or up, a pie follows the text.
  rerender(<PieChart label="Spending" data={data} direction="right-to-left" />);
  expect(slices(container)[0]!.getAttribute("d")).toMatch(/A [\d.]+ [\d.]+ 0 0 0 /);
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(false);
  hoverSlice(container, 1, -1);
  expect(screen.getByRole("tooltip").textContent).toBe("Food: 30 (30%)");
  leave(container);
  rerender(<PieChart label="Spending" data={data} direction="top-to-bottom" />);
  expect(container.querySelector("[data-flow]")!.hasAttribute("data-follows")).toBe(true);
  rerender(<PieChart label="Spending" data={data} direction="right-to-left" />);
  const drawing = screen.getByRole("img");
  fireEvent.keyDown(drawing, { key: "ArrowLeft" });
  fireEvent.keyDown(drawing, { key: "ArrowLeft" });
  expect(screen.getByRole("tooltip").textContent).toBe("Food: 30 (30%)");
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  expect(screen.getByRole("tooltip").textContent).toBe("Rent: 50 (50%)");
});

test("it draws in its measured size, again whenever it changes", () => {
  const observers: ResizeObserverCallback[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  const { container } = render(<PieChart label="Spending" data={data} height={200} />);
  const plot = container.querySelector<HTMLElement>("[data-plot]")!;
  expect(plot.style.getPropertyValue("--chart-height")).toBe("200px");
  expect(screen.getByRole("img").getAttribute("viewBox")).toBe("0 0 480 256");
  Object.defineProperty(plot, "clientWidth", { value: 300, configurable: true });
  Object.defineProperty(plot, "clientHeight", { value: 200, configurable: true });
  act(() => observers[0]!([], {} as ResizeObserver));
  expect(screen.getByRole("img").getAttribute("viewBox")).toBe("0 0 300 200");
  // The same size again draws nothing new.
  act(() => observers[0]!([], {} as ResizeObserver));
  expect(screen.getByRole("img").getAttribute("viewBox")).toBe("0 0 300 200");
});

test("the frame builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <PieChart label="Spending" data={data} {...(base as object)} />,
    (container) => container.querySelector("[data-chart]")!,
    // Its direction is the chart's own: the way its slices turn.
    { without: ["direction"] },
  );
});

test("its parts build on Box: each slice, the legend, each entry and the tip's bubble", () => {
  buildsOnBox(
    (base) => <PieChart label="Spending" data={data} mark={base} />,
    // Marks drawn alike share their group, which carries their look.
    (container) => container.querySelector("[data-chart-item]")!.closest("[data-chart-group]")!,
    // A slice is a path: it holds nothing, and its color is its slice's.
    { without: ["prefix", "suffix", "icon", "color", "glow", "as"] },
  );
  buildsOnBox(
    (base) => <PieChart label="Spending" data={data} legendBox={base} />,
    (container) => container.querySelector("[data-legend]")!,
  );
  buildsOnBox(
    (base) => <PieChart label="Spending" data={data} legendItem={base} />,
    (container) => container.querySelector("[data-legend] > *")!,
  );
  const { container } = render(
    <PieChart label="Spending" data={data} color="red" bubble={{ variant: "filled", className: "mine" }} />,
  );
  hoverSlice(container, 0);
  const bubble = screen.getByRole("tooltip");
  expect(bubble.getAttribute("data-variant")).toBe("filled");
  expect(bubble.getAttribute("data-color")).toBe("red");
  expect(bubble.classList).toContain("mine");
  expect(bubble.hasAttribute("data-background-color")).toBe(false);
});

test("its style: every slice is drawn like a box, and comes in only where motion is welcome", () => {
  const sheet = compiledStyle("chart-svg-renderer");
  expect(sheet).toMatch(/fill: var\(--chart-mark-paint, var\(--box-background\)\)/);
  expect(sheet).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
});

test("between slices and outside the pie, the pointer finds nothing", () => {
  const { container } = render(<PieChart label="Spending" data={data} donut />);
  pointTo(container, { x: 240, y: 128 });
  expect(screen.queryByRole("tooltip")).toBeNull();
  pointTo(container, { x: 10, y: 10 });
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("filled, hovering a slice or its legend entry turns every other slice and swatch transparent", () => {
  const { container } = render(<PieChart label="Spending" data={data} variant="filled" />);
  const swatches = () => [...container.querySelectorAll('[data-legend] [aria-hidden="true"]')];
  const variants = (elements: Element[]) => elements.map((element) => lookOf(element).getAttribute("data-variant"));
  hoverSlice(container, 1);
  expect(variants(slices(container))).toEqual(["transparent", "filled", "transparent"]);
  expect(variants(swatches())).toEqual(["transparent", "filled", "transparent"]);
  leave(container);
  fireEvent.pointerEnter(container.querySelector("[data-legend]")!.children[2]!);
  expect(variants(slices(container))).toEqual(["transparent", "transparent", "filled"]);
  expect(variants(swatches())).toEqual(["transparent", "transparent", "filled"]);
});
