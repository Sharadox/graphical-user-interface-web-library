import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { BarChart } from "@sharadox/graphical-user-interface-web-library/bar-chart";
import { ChartFrame, markProperties, markVariant } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import { chartFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import type { ChartDirection, ChartFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";
import type { ChartFrameProperties } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import type { ChartSize } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import { barChartModel } from "@sharadox/graphical-user-interface-web-library/bar-chart-model";
import { renderToString } from "react-dom/server";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

test("screen readers hear each mark the keyboard reaches, in either renderer; the pointer alone says nothing", () => {
  const { container } = render(
    <BarChart label="Sales" labels={["Jan", "Feb"]} series={[{ label: "Shop", values: [10, 40] }]} />,
  );
  const announcement = () => container.querySelector("[aria-live]")!;
  expect(announcement().getAttribute("aria-live")).toBe("polite");
  expect(announcement().textContent).toBe("");
  const drawing = screen.getByRole("img");
  fireEvent.keyDown(document.body, { key: "Tab" });
  act(() => drawing.focus());
  expect(announcement().textContent).toBe("Jan: 10");
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  expect(announcement().textContent).toBe("Feb: 40");
  fireEvent.keyDown(drawing, { key: "Escape" });
  expect(announcement().textContent).toBe("");
  expect(compiledStyle("chart-frame")).toMatch(/\.announcement \{[^}]*clip-path: inset\(50%\)/);
});

test("thousands of values: no words made but the axes' while drawing; the table is built once the page is idle", async () => {
  const format = vi.fn((value: number) => `${value} points`);
  const labels = Array.from({ length: 1000 }, (_, index) => String(index));
  const { container } = render(
    <BarChart
      label="Many"
      labels={labels}
      series={[{ label: "S", values: labels.map(Number) }]}
      format={format}
      renderer="svg"
    />,
  );
  expect(format.mock.calls.length).toBeLessThan(50);
  expect(container.querySelectorAll("table tbody tr")).toHaveLength(0);
  await vi.waitFor(() => expect(container.querySelectorAll("table tbody tr")).toHaveLength(1000));
  const table = container.querySelector("table")!;
  expect(table.querySelector("caption")!.textContent).toBe("Many");
  expect([...table.querySelectorAll("tbody tr")][999]!.textContent).toBe("999999 points");
  expect(table.querySelector("th")!.getAttribute("scope")).toBe("col");
  expect(table.querySelector("tbody th")!.getAttribute("scope")).toBe("row");
  // Only the item reached makes its words.
  const before = format.mock.calls.length;
  fireEvent.keyDown(screen.getByRole("img"), { key: "End" });
  expect(screen.getByRole("tooltip").textContent).toBe("999: 999 points");
  expect(format.mock.calls.length - before).toBeLessThan(5);
});

test("the model is laid out once per size and direction, never again as the pointer or the keyboard moves", () => {
  const model = vi.fn((size: ChartSize, flow: ChartFlow) =>
    barChartModel({
      ...size,
      labels: ["Jan", "Feb"],
      series: [{ label: "Shop", values: [10, 40] }],
      colors: ["index"],
      stacked: false,
      direction: flow.direction,
      axes: true,
      grid: true,
      valueText: String,
    }),
  );
  const flow = (direction: ChartDirection | undefined) => chartFlow(direction, "left-to-right");
  render(
    <ChartFrame
      label="Sales"
      tip={(item) => ["Jan: 10", "Feb: 40"][item]!}
      table={() => ({ head: [], rows: [] })}
      model={model}
      flow={flow}
    />,
  );
  const calls = model.mock.calls.length;
  const drawing = screen.getByRole("img");
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  fireEvent.keyDown(drawing, { key: "ArrowRight" });
  fireEvent.pointerMove(drawing, { clientX: 1, clientY: 1 });
  expect(model.mock.calls.length).toBe(calls);
});

test("the pointer finds what is drawn under it whatever size the drawing is shown at", () => {
  const { container } = render(
    <BarChart label="Sales" labels={["Jan", "Feb"]} series={[{ label: "Shop", values: [10, 40] }]} />,
  );
  const drawing = screen.getByRole("img");
  // Shown at half its size, 10 pixels in from the page's left.
  drawing.getBoundingClientRect = () => ({ left: 10, top: 0, width: 240, height: 128 }) as DOMRect;
  const february = container.querySelector("[data-chart-item='1']")!;
  const x = Number(february.getAttribute("x")) + Number(february.getAttribute("width")) / 2;
  const y = Number(february.getAttribute("y")) + 1;
  fireEvent.pointerMove(drawing, { clientX: 10 + x / 2, clientY: y / 2 });
  expect(screen.getByRole("tooltip").textContent).toBe("Feb: 40");
});

test("a gradient followed right to left runs as CSS draws it: the drawing is mirrored, so its gradient too", () => {
  vi.stubGlobal(
    "getComputedStyle",
    (element: Element) =>
      ({
        direction: "rtl",
        fontSize: "14px",
        getPropertyValue: (name: string) =>
          element.getAttribute("data-color") === "rainbow" && name === "--current-color-gradient"
            ? "linear-gradient(90deg, red, blue)"
            : "",
      }) as unknown as CSSStyleDeclaration,
  );
  const { container } = render(
    <BarChart label="Sales" labels={["Jan"]} series={[{ label: "Shop", values: [10], color: "rainbow" }]} />,
  );
  // 90° mirrored is 270°: from the right edge, drawn mirrored, it runs from the left as CSS paints it.
  const gradient = container.querySelector("linearGradient")!;
  expect([gradient.getAttribute("x1"), gradient.getAttribute("x2")]).toEqual(["480", "0"]);
  vi.unstubAllGlobals();
});

test("a mark rests transparent in its color's pressed tint, and fills only while it is interacted with", () => {
  const rest = markProperties({ "data-chart-item": 0, state: "index" }, {}, "outlined");
  expect(rest).toMatchObject({ variant: "transparent", state: "active", "data-chart-item": 0 });
  const interacted = markProperties({ "data-chart-item": 0, state: "hover" }, {}, "outlined");
  expect(interacted).toMatchObject({ variant: "filled", state: "hover" });
  // On any variant but filled (or none given) the same.
  for (const variant of ["transparent", "inline", undefined])
    expect(markProperties({ state: "index" }, {}, variant)).toMatchObject({ variant: "transparent", state: "active" });
});

test("on a filled chart, every mark is filled", () => {
  expect(markProperties({ state: "index" }, {}, "filled")).toMatchObject({ variant: "filled", state: "active" });
  expect(markProperties({ state: "hover" }, {}, "filled")).toMatchObject({ variant: "filled", state: "hover" });
});

test("on a filled chart, while one mark is focused, every other turns transparent to focus it", () => {
  expect(markProperties({ state: "hover", "data-chart-focus": "self" }, {}, "filled")).toMatchObject({
    variant: "filled",
    state: "hover",
  });
  expect(markProperties({ state: "index", "data-chart-focus": "other" }, {}, "filled")).toMatchObject({
    variant: "transparent",
    state: "active",
    "data-chart-focus": "other",
  });
});

test("off a fill, a mark focused without the pointer on it (its series, from the legend) fills too", () => {
  expect(markProperties({ state: "index", "data-chart-focus": "self" }, {}, "outlined")).toMatchObject({
    variant: "filled",
    state: "active",
  });
  expect(markProperties({ state: "index", "data-chart-focus": "other" }, {}, "outlined")).toMatchObject({
    variant: "transparent",
  });
});

test("the focus per breakpoint: on a filled one the others go transparent, on the rest the focused fills", () => {
  const variant = { base: "outlined", 960: "filled" };
  expect(markVariant(variant, "other")).toEqual({ base: "transparent", 960: "transparent" });
  expect(markVariant(variant, "self")).toEqual({ base: "filled", 960: "filled" });
  expect(markVariant("filled", "other")).toBe("transparent");
});

test("a variant per breakpoint: filled where the chart is, transparent elsewhere", () => {
  expect(markVariant({ base: "outlined", 960: "filled" })).toEqual({ base: "transparent", 960: "filled" });
  expect(markVariant("filled")).toBe("filled");
  expect(markVariant("outlined")).toBe("transparent");
  expect(markVariant(undefined)).toBe("transparent");
});

test("the mark part's properties win; its handlers join the item's, and their styles merge", () => {
  const mine = vi.fn();
  const enter = vi.fn();
  const marked = markProperties(
    { state: "hover", onPointerEnter: enter, style: { "--chart-mark-paint": "url(#a)" } },
    { variant: "outlined", state: "enabled", onPointerEnter: mine, style: { opacity: 0.5 } },
    "outlined",
  );
  expect(marked).toMatchObject({ variant: "outlined", state: "enabled" });
  expect(marked.style).toEqual({ opacity: 0.5, "--chart-mark-paint": "url(#a)" });
  (marked.onPointerEnter as () => void)();
  expect([mine, enter].map((handler) => handler.mock.calls.length)).toEqual([1, 1]);
});

test("its grid and baseline show on a fill too: in the text on it, at the see-through alpha", () => {
  const sheet = compiledStyle("chart-axis");
  for (const selector of [/\.grid line/, /\.baseline/])
    expect(sheet).toMatch(
      new RegExp(
        `${selector.source} \\{[^}]*stroke: color-mix\\(in srgb, rgb\\(var\\(--current-on-color-rgb\\) ?/ ?var\\(--current-transparent-color-rgb-alpha\\)\\) calc\\(var\\(--box-on-fill, 0\\) \\* 100%\\)`,
      ),
    );
});

const pendingModel = () =>
  vi.fn((size: ChartSize, flow: ChartFlow) =>
    barChartModel({
      ...size,
      labels: ["Jan", "Feb"],
      series: [{ label: "Shop", values: [10, 40] }],
      colors: ["index"],
      stacked: false,
      direction: flow.direction,
      axes: true,
      grid: true,
      valueText: String,
    }),
  );
const pendingFrame = (model: ReturnType<typeof pendingModel>, direction?: ChartFrameProperties["direction"]) => (
  <ChartFrame
    label="Sales"
    direction={direction}
    tip={(item) => ["Jan: 10", "Feb: 40"][item]!}
    table={() => ({ head: [], rows: [] })}
    model={model}
    flow={(now) => chartFlow(now, "left-to-right")}
  />
);
const perWidth = { base: "top-to-bottom", 960: "left-to-right" } as const;

test("a direction per breakpoint: the server draws its loading state (the skeleton's shimmer), never a direction", () => {
  const model = pendingModel();
  const host = document.createElement("div");
  host.innerHTML = renderToString(pendingFrame(model, perWidth));
  const figure = host.querySelector("[data-chart]")!;
  expect(figure.getAttribute("aria-busy")).toBe("true");
  expect(host.querySelector("[data-plot] [data-part='shimmer']")!.getAttribute("aria-hidden")).toBe("true");
  // Nothing laid out: no marks, no axes, the model never asked.
  expect(model).not.toHaveBeenCalled();
  expect(host.querySelector("[data-chart-item]")).toBeNull();
  expect(host.querySelector("[data-baseline]")).toBeNull();
  // Still named for screen readers.
  expect(host.querySelector("title")!.textContent).toBe("Sales");
  const sheet = compiledStyle("chart-frame");
  expect(sheet).toMatch(/\.shimmer \{[^}]*position: absolute;[^}]*inset: 0/);
  expect(sheet).toMatch(/\.shimmer \{[^}]*animation: shimmer/);
});

test("a direction per breakpoint: once the client knows its width, it draws once, in the direction that applies", () => {
  vi.stubGlobal("innerWidth", 1200);
  const model = pendingModel();
  const { container } = render(pendingFrame(model, perWidth));
  expect(model.mock.calls.map(([, flow]) => flow.direction)).not.toContain("top-to-bottom");
  expect(model).toHaveBeenCalled();
  expect(container.querySelector("[data-part='shimmer']")).toBeNull();
  expect(container.querySelector("[data-chart]")!.hasAttribute("aria-busy")).toBe(false);
  expect(container.querySelectorAll("[data-chart-item]")).toHaveLength(2);
  vi.unstubAllGlobals();
});

test("a single direction (or none) draws on the server as it is: no loading state", () => {
  for (const direction of [undefined, "top-to-bottom"] as const) {
    const host = document.createElement("div");
    host.innerHTML = renderToString(pendingFrame(pendingModel(), direction));
    expect(host.querySelector("[data-part='shimmer']")).toBeNull();
    expect(host.querySelector("[data-chart]")!.hasAttribute("aria-busy")).toBe(false);
    expect(host.querySelectorAll("[data-chart-item]")).toHaveLength(2);
  }
});
