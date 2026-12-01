import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { BarChart } from "@sharadox/graphical-user-interface-web-library/bar-chart";
import { CHART_WEB_GL_THRESHOLD } from "@sharadox/graphical-user-interface-web-library/chart-renderer";
import { releaseSharedWebGl } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-context";
import { LineChart } from "@sharadox/graphical-user-interface-web-library/line-chart";
import { PieChart } from "@sharadox/graphical-user-interface-web-library/pie-chart";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { leave, pointTo } from "@sharadox/graphical-user-interface-web-library/test-fixture/chart-pointer";
import {
  fakeWebGlContext,
  type FakeWebGlContext,
} from "@sharadox/graphical-user-interface-web-library/test-fixture/web-gl-context";

let gl: ReturnType<typeof fakeWebGlContext>;
let getContext: ReturnType<typeof vi.spyOn>;

/** Each probe's look as the browser would resolve it: its color's red channel, its state's alpha. */
const COLORS: Record<string, number> = { index: 10, blue: 20, green: 30, rainbow: 40 };
const ALPHAS: Record<string, string> = { active: "0.25", hover: "1" };

/** The browser's computed style of an element: probes painted by their color, variant and state. */
function computedStyle(element: Element, { direction = "ltr", gradient = "" } = {}) {
  const color = COLORS[element.getAttribute("data-color") ?? ""] ?? 0;
  const filled = element.getAttribute("data-variant") === "filled";
  const alpha = filled ? "1" : (ALPHAS[element.getAttribute("data-state") ?? ""] ?? "0.5");
  return {
    direction,
    fontSize: "14px",
    backgroundColor: `rgba(${color}, 0, 0, ${alpha})`,
    borderTopWidth: element.getAttribute("data-variant") === "outlined" ? "1px" : "0px",
    borderTopColor: "rgb(0, 0, 255)",
    borderTopLeftRadius: "24px",
    getPropertyValue: (name: string) =>
      name === "--current-color-gradient" && element.getAttribute("data-color") === "rainbow" ? gradient : "",
  } as unknown as CSSStyleDeclaration;
}

/** Each chart's own canvas: what the shared context's drawing is copied to. */
let surface: { clearRect: ReturnType<typeof vi.fn>; drawImage: ReturnType<typeof vi.fn> };

beforeEach(() => {
  releaseSharedWebGl();
  gl = fakeWebGlContext();
  surface = { clearRect: vi.fn(), drawImage: vi.fn() };
  getContext = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation(((kind: string) => (kind === "webgl" ? gl : surface)) as never);
  vi.stubGlobal("getComputedStyle", (element: Element) => {
    const style = computedStyle(element);
    // The line probe: twice the line's thickness.
    return element.hasAttribute("data-chart-line-probe") ? { ...style, borderTopWidth: "3px" } : style;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const labels = ["Jan", "Feb", "Mar"];
const series = [
  { label: "Shop", values: [10, 40, 20] },
  { label: "Online", values: [30, 20, 10] },
];

/** The flat colors drawn, in order. */
const colors = (context: FakeWebGlContext) =>
  (context.uniform4f as ReturnType<typeof vi.fn>).mock.calls.map((call) => call.slice(1));

test("forced to WebGL, the marks are drawn by the graphics card on a canvas over the SVG's axes", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  expect(container.querySelectorAll("[data-chart-item]")).toHaveLength(0);
  expect(container.querySelector("[data-axis]")).not.toBeNull();
  const canvas = container.querySelector("canvas")!;
  expect(canvas.getAttribute("aria-hidden")).toBe("true");
  expect(canvas.closest("[data-plot]")).not.toBeNull();
  expect(getContext).toHaveBeenCalledWith("webgl", expect.objectContaining({ premultipliedAlpha: true, depth: true }));
  expect(canvas.width).toBe(480 * window.devicePixelRatio);
  expect(gl.drawArrays).toHaveBeenCalled();
  // The same colors as SVG: each mark's look resolved by the browser on a hidden box of the same look.
  const probes = [...container.querySelectorAll("[data-chart-probe]")];
  expect(probes.length).toBe(2 * 4);
  expect(probes.every((probe) => probe.closest("[hidden]"))).toBe(true);
  // At rest, off a fill: each series' color in its pressed tint.
  expect(colors(gl)).toEqual([
    [10 / 255, 0, 0, 0.25],
    [20 / 255, 0, 0, 0.25],
  ]);
  // Its canvas lies over the drawing, letting the pointer through.
  expect(compiledStyle("chart-web-gl-renderer")).toMatch(/\.canvas \{[^}]*pointer-events: none/);
  expect(compiledStyle("chart-web-gl-renderer")).toMatch(/\.probe \{[^}]*transition: none/);
});

test("the pointer and the keyboard work the same: a mark hovered is redrawn in its hover look, its tip shown", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  gl.uniform4f.mockClear();
  // January's shop bar: the first, at the left.
  pointTo(container, { x: 80, y: 200 });
  expect(screen.getByRole("tooltip").textContent).toBe("Jan · Shop: 10");
  expect(colors(gl)).toContainEqual([10 / 255, 0, 0, 1]);
  leave(container);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("the canvas is sized again only when the drawing's size changes, so a redraw never reallocates it", () => {
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  const canvas = container.querySelector("canvas")!;
  let sized = 0;
  const width = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width")!;
  Object.defineProperty(canvas, "width", {
    get: () => width.get!.call(canvas),
    set: (value: number) => {
      sized++;
      width.set!.call(canvas, value);
    },
  });
  pointTo(container, { x: 80, y: 200 });
  leave(container);
  expect(sized).toBe(0);
});

test("moving over thousands of points uploads only the mark the pointer is on, never the whole chart again", () => {
  const many = Array.from({ length: 4000 }, (_, index) => String(index));
  const { container } = render(
    <LineChart label="Visits" labels={many} series={[{ label: "Visits", values: many.map(Number) }]} axes={false} />,
  );
  expect(container.querySelector("canvas")).not.toBeNull();
  pointTo(container, { x: 100, y: 128 });
  gl.bufferData.mockClear();
  pointTo(container, { x: 300, y: 128 });
  const uploaded = gl.bufferData.mock.calls.map((call) => (call[1] as Float32Array).length);
  expect(uploaded).toHaveLength(1);
  expect(uploaded[0]).toBeLessThan(1000);
});

test("a chart laid out again (resized) draws its new geometry, never the arrays kept for the last one", () => {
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
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  gl.bufferData.mockClear();
  const plot = container.querySelector<HTMLElement>("[data-plot]")!;
  Object.defineProperty(plot, "clientWidth", { value: 240, configurable: true });
  act(() => observers.forEach((observer) => observer([], {} as ResizeObserver)));
  const xs = gl.bufferData.mock.calls.flatMap((call) =>
    [...(call[1] as Float32Array)].filter((_, index) => index % 4 === 0),
  );
  expect(xs.length).toBeGreaterThan(0);
  expect(Math.max(...xs)).toBeLessThanOrEqual(240);
});

test("any number of charts share one WebGL context, each copying its drawing to its own canvas", () => {
  const { container, unmount } = render(
    <>
      {Array.from({ length: 20 }, (_, index) => (
        <BarChart key={index} label="Sales" labels={labels} series={series} renderer="web-gl" />
      ))}
    </>,
  );
  expect(getContext.mock.calls.filter((call: unknown[]) => call[0] === "webgl")).toHaveLength(1);
  expect(container.querySelectorAll("canvas")).toHaveLength(20);
  expect(surface.drawImage).toHaveBeenCalledTimes(20);
  // The drawing is in the bottom left of the shared canvas: copied out at the chart's size, after clearing the last.
  const [source, sourceX, sourceY, width, height, x, y, targetWidth, targetHeight] = surface.drawImage.mock.calls[0]!;
  expect(source).toBeInstanceOf(HTMLCanvasElement);
  expect([sourceX, sourceY, width, height, x, y, targetWidth, targetHeight]).toEqual([
    0,
    (source as HTMLCanvasElement).height - 256,
    480,
    256,
    0,
    0,
    480,
    256,
  ]);
  expect(surface.clearRect).toHaveBeenCalledWith(0, 0, 480, 256);
  // Each chart going lets its buffers go.
  const deleted = gl.deleteBuffer.mock.calls.length;
  unmount();
  expect(gl.deleteBuffer.mock.calls.length).toBeGreaterThan(deleted);
});

test("past the threshold of marks, automatically WebGL; up to it, SVG", () => {
  const many = Array.from({ length: CHART_WEB_GL_THRESHOLD + 1 }, (_, index) => String(index));
  const { container, rerender } = render(
    <BarChart label="Sales" labels={many} series={[{ label: "Shop", values: many.map(Number) }]} axes={false} />,
  );
  expect(container.querySelector("canvas")).not.toBeNull();
  rerender(
    <BarChart
      label="Sales"
      labels={many.slice(1)}
      series={[{ label: "Shop", values: many.map(Number) }]}
      axes={false}
    />,
  );
  expect(container.querySelector("canvas")).toBeNull();
  expect(container.querySelectorAll("[data-chart-item]")).toHaveLength(CHART_WEB_GL_THRESHOLD);
});

test("where there is no WebGL, or its shaders don't compile, SVG draws instead", () => {
  getContext.mockReturnValue(null);
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  expect(container.querySelector("canvas")).toBeNull();
  expect(container.querySelectorAll("[data-chart-item]")).toHaveLength(6);
  cleanup();
  releaseSharedWebGl();
  const failing = fakeWebGlContext({ compiles: false });
  getContext.mockImplementation(((kind: string) => (kind === "webgl" ? failing : surface)) as never);
  const { container: failed } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  expect(failed.querySelectorAll("[data-chart-item]")).toHaveLength(6);
});

test("it draws again whenever the style changes: a style chosen on the page, or the system's color scheme", async () => {
  const listeners: (() => void)[] = [];
  const removed = vi.fn();
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: (_: string, listener: () => void) => listeners.push(listener),
    removeEventListener: removed,
  }));
  const { unmount } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  const draws = () => gl.clear.mock.calls.length;
  const before = draws();
  act(() => document.documentElement.setAttribute("data-style-color", "dark"));
  await vi.waitFor(() => expect(draws()).toBeGreaterThan(before));
  const after = draws();
  // Anything else changing on the page draws nothing.
  act(() => document.body.appendChild(document.createElement("div")).setAttribute("data-state", "hover"));
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(draws()).toBe(after);
  act(() => listeners.forEach((listener) => listener()));
  expect(draws()).toBeGreaterThan(after);
  unmount();
  expect(removed).toHaveBeenCalled();
  document.documentElement.removeAttribute("data-style-color");
});

test("an outlined mark is outlined by its border, as in SVG", () => {
  render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" mark={{ variant: "outlined" }} />);
  expect(colors(gl)).toContainEqual([0, 0, 1, 1]);
});

test("a gradient color paints its marks with its gradient, across the drawing as CSS draws it", () => {
  vi.stubGlobal("getComputedStyle", (element: Element) =>
    computedStyle(element, { gradient: "linear-gradient(90deg, rgb(255 0 0), rgb(0 0 255), currentcolor)" }),
  );
  // Where there is no canvas to read a color by, that stop is clear.
  getContext.mockImplementation(((kind: string, options?: { willReadFrequently?: boolean }) =>
    kind === "webgl" ? gl : options?.willReadFrequently ? null : surface) as never);
  render(<PieChart label="Spending" data={[{ label: "Rent", value: 5, color: "rainbow" }]} renderer="web-gl" />);
  expect(gl.uniform1i).toHaveBeenCalledWith({ name: "stops" }, 3);
  expect([...(gl.uniform4fv.mock.calls[0]![1] as Float32Array).slice(8, 12)]).toEqual([0, 0, 0, 0]);
  expect(gl.uniform2f).toHaveBeenCalledWith({ name: "gradientEnd" }, 480, 128);
});

test("a line is stroked twice the line's thickness; quiet points are drawn only while hovered", () => {
  const { container } = render(
    <LineChart label="Visits" labels={labels} series={[series[0]!]} points={false} area renderer="web-gl" />,
  );
  // An area, a line (its segments, then its round joins as points), no point.
  expect(gl.drawArrays.mock.calls.map(([mode]) => mode)).toEqual([gl.TRIANGLES, gl.TRIANGLES, gl.POINTS]);
  gl.drawArrays.mockClear();
  pointTo(container, { x: 0, y: 0 });
  expect(gl.drawArrays.mock.calls.map(([mode]) => mode)).toEqual([gl.TRIANGLES, gl.TRIANGLES, gl.POINTS, gl.POINTS]);
});

test("following right-to-left text, the graphics card mirrors the drawing as the style sheet mirrors SVG", () => {
  vi.stubGlobal("getComputedStyle", (element: Element) => computedStyle(element, { direction: "rtl" }));
  render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  expect(gl.uniform1f.mock.calls.filter((call) => call[0].name === "mirrored").at(-1)![1]).toBe(1);
  cleanup();
  gl.uniform1f.mockClear();
  render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" direction="right-to-left" />);
  expect(gl.uniform1f.mock.calls.filter((call) => call[0].name === "mirrored").at(-1)![1]).toBe(0);
});

test("a color the browser resolves to nothing draws transparent; a screen without a pixel ratio counts one", () => {
  vi.stubGlobal("devicePixelRatio", 0);
  vi.stubGlobal(
    "getComputedStyle",
    (element: Element) =>
      ({
        ...computedStyle(element),
        backgroundColor: "",
        borderTopWidth: "1px",
        borderTopColor: "",
        borderTopLeftRadius: "",
      }) as never,
  );
  const { container } = render(<BarChart label="Sales" labels={labels} series={series} renderer="web-gl" />);
  expect(colors(gl)).toContainEqual([0, 0, 0, 0]);
  expect(container.querySelector("canvas")!.width).toBe(480);
});
