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
  expect(sheet).toMatch(/position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;/);
  // Never thrown to an edge of the screen, away from its anchor: when nothing fits, it stays where it was placed.
  expect(sheet).not.toMatch(/@position-try/);
});

test("shown, a panel goes under what stays above floating panels (the bar), raised again after it, focus kept", () => {
  const { show, hide } = stubPopover();
  // Hidden, a popover loses the focus inside it, as a browser's would.
  hide.mockImplementation(function (this: HTMLElement) {
    this.removeAttribute("data-popover-open");
    if (this.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  });
  const page = (shown: boolean) => (
    <>
      <header data-above-floating="" data-testid="bar">
        <a href="/en">Home</a>
      </header>
      <Panel shown={shown} />
    </>
  );
  const { rerender } = render(page(false));
  const bar = screen.getByTestId("bar");
  const home = screen.getByRole("link", { name: "Home" });
  home.focus();
  rerender(page(true));
  // The panel first, then the bar again: last in the top layer, above it.
  expect(show.mock.contexts).toEqual([screen.getByTestId("panel"), bar]);
  expect(hide.mock.contexts).toEqual([bar]);
  expect(document.activeElement).toBe(home);
});

test("a panel inside what stays above (a select in the bar), or in a dialog, raises nothing", () => {
  const { show, hide } = stubPopover();
  render(
    <header data-above-floating="">
      <Panel shown />
    </header>,
  );
  expect(show).toHaveBeenCalledTimes(1);
  cleanup();
  show.mockClear();
  hide.mockClear();
  // A modal dialog stays above everything: a panel in it never brings the bar above it.
  render(
    <>
      <header data-above-floating="" />
      <dialog open>
        <Panel shown />
      </dialog>
    </>,
  );
  expect(show).toHaveBeenCalledTimes(1);
  expect(hide).not.toHaveBeenCalled();
});

test("with no focus to keep, or the focus outside, raising moves none", () => {
  const { show } = stubPopover();
  const outside = document.createElement("button");
  document.body.append(outside);
  outside.focus();
  render(
    <>
      <header data-above-floating="" />
      <Panel shown />
    </>,
  );
  expect(show).toHaveBeenCalledTimes(2);
  expect(document.activeElement).toBe(outside);
  outside.remove();
});
