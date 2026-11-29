import { join } from "node:path";
import { compileString } from "sass";
import { useRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { TopLayerOptions } from "@sharadox/graphical-user-interface-web-library/top-layer/type";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
});

/** happy-dom has no popover: shown and hidden as a browser would, counted. */
function stubPopover() {
  const show = vi.fn(function (this: HTMLElement) {
    this.setAttribute("data-popover-open", "");
  });
  const hide = vi.fn(function (this: HTMLElement) {
    this.removeAttribute("data-popover-open");
  });
  HTMLElement.prototype.showPopover = show;
  HTMLElement.prototype.hidePopover = hide;
  return { show, hide };
}

function Panel({ shown, ...options }: { shown: boolean } & TopLayerOptions) {
  const panel = useRef<HTMLDivElement>(null);
  useTopLayer(panel, shown, options);
  return (
    <div data-testid="anchor">
      <button type="button">Field</button>
      <div ref={panel} popover="manual" data-testid="panel" style={{ margin: "4px 0" }} />
    </div>
  );
}

const rectangle = (top: number, left: number, width: number, height: number) =>
  ({ top, left, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;

test("shown, the panel goes in the top layer, anchored to its parent by a name of its own; hidden, it leaves", () => {
  const { show, hide } = stubPopover();
  const { rerender } = render(<Panel shown={false} />);
  const anchor = screen.getByTestId("anchor");
  const panel = screen.getByTestId("panel");
  expect(show).not.toHaveBeenCalled();
  rerender(<Panel shown />);
  expect(show).toHaveBeenCalledTimes(1);
  expect(show.mock.contexts[0]).toBe(panel);
  const name = anchor.style.getPropertyValue("anchor-name");
  expect(name).toMatch(/^--top-layer-[\w-]+$/);
  expect(panel.style.getPropertyValue("position-anchor")).toBe(name);
  // Anchor positioning places it: no coordinates.
  expect(panel.style.top).toBe("");
  rerender(<Panel shown={false} />);
  expect(hide).toHaveBeenCalledTimes(1);
  expect(anchor.style.getPropertyValue("anchor-name")).toBe("");
  expect(panel.style.getPropertyValue("position-anchor")).toBe("");
});

test("two panels have two names", () => {
  stubPopover();
  render(
    <>
      <Panel shown />
      <Panel shown />
    </>,
  );
  const [first, second] = screen.getAllByTestId("anchor");
  expect(first!.style.getPropertyValue("anchor-name")).not.toBe(second!.style.getPropertyValue("anchor-name"));
});

test("without the Popover API it still shows, in place, and a panel gone from the page isn't hidden again", () => {
  const { rerender, unmount } = render(<Panel shown />);
  expect(screen.getByTestId("anchor").style.getPropertyValue("anchor-name")).not.toBe("");
  rerender(<Panel shown={false} />);
  const { hide } = stubPopover();
  rerender(<Panel shown />);
  screen.getByTestId("panel").remove();
  unmount();
  expect(hide).not.toHaveBeenCalled();
});

test("without anchor positioning, it is placed by its anchor's box, following scrolls and resizes", () => {
  stubPopover();
  vi.spyOn(Object.getPrototypeOf(CSS) as typeof CSS, "supports").mockImplementation(
    (condition: string) => condition !== "anchor-name: --a",
  );
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  let anchorBox = rectangle(100, 100, 200, 40);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.dataset.testid === "anchor" ? anchorBox : rectangle(0, 0, 300, 192);
  });
  const { rerender } = render(<Panel shown matchWidth />);
  const anchor = screen.getByTestId("anchor");
  const panel = screen.getByTestId("panel");
  expect(anchor.style.getPropertyValue("anchor-name")).toBe("");
  // Below, its start edge on the field's; its margins (4 above and below) are the space between them.
  expect([panel.style.top, panel.style.left, panel.style.inlineSize]).toEqual(["140px", "100px", "200px"]);
  // Scrolled (anything, caught on its way down) near the bottom: above.
  anchorBox = rectangle(700, 100, 250, 40);
  fireEvent.scroll(screen.getByRole("button"));
  expect([panel.style.top, panel.style.inlineSize]).toEqual(["500px", "250px"]);
  anchorBox = rectangle(300, 50, 200, 40);
  fireEvent(window, new Event("resize"));
  expect([panel.style.top, panel.style.left]).toEqual(["340px", "50px"]);
  // Hidden, it no longer follows.
  rerender(<Panel shown={false} />);
  anchorBox = rectangle(10, 10, 200, 40);
  fireEvent.scroll(window);
  fireEvent(window, new Event("resize"));
  expect(panel.style.top).toBe("340px");
});

test("without anchor positioning, any placement, in the text's direction, its own width unless told", () => {
  stubPopover();
  vi.spyOn(Object.getPrototypeOf(CSS) as typeof CSS, "supports").mockReturnValue(false);
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.dataset.testid === "anchor" ? rectangle(400, 400, 200, 40) : rectangle(0, 0, 300, 192);
  });
  const { rerender } = render(<Panel shown placement={{ horizontal: "end", vertical: "center" }} />);
  const panel = screen.getByTestId("panel");
  expect([panel.style.top, panel.style.left, panel.style.inlineSize]).toEqual(["320px", "600px", ""]);
  rerender(<Panel shown={false} />);
  screen.getByTestId("anchor").style.direction = "rtl";
  rerender(<Panel shown placement={{ horizontal: "end", vertical: "center" }} />);
  expect(panel.style.left).toBe("100px");
});

test("its style: fixed in the top layer, over the browser's popover defaults, flipping when there's no room", () => {
  const sheet = compileString('@use "top-layer"; .panel { @include top-layer.panel; }', {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.panel \{[^}]*position: fixed;[^}]*inset: auto;[^}]*margin: 0;/);
  expect(sheet).toMatch(
    /position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline, --top-layer-below-start, --top-layer-above-start, --top-layer-below-end, --top-layer-above-end/,
  );
  // Last, when its anchor is half out of sight: below or above it, held to the viewport's start or end edge.
  expect(sheet).toMatch(
    /@position-try --top-layer-below-start \{[^}]*top: anchor\(bottom\);[^}]*inset-inline-start: 0;/,
  );
  expect(sheet).toMatch(/@position-try --top-layer-above-end \{[^}]*bottom: anchor\(top\);[^}]*inset-inline-end: 0;/);
});
