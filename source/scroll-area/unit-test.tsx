import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ScrollArea } from "@sharadox/graphical-user-interface-web-library/scroll-area";
import type { ScrollAreaProperties } from "@sharadox/graphical-user-interface-web-library/scroll-area/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

const observers: { callback: ResizeObserverCallback; observed: Element[]; disconnected: boolean }[] = [];

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      entry: (typeof observers)[number];
      constructor(callback: ResizeObserverCallback) {
        this.entry = { callback, observed: [], disconnected: false };
        observers.push(this.entry);
      }
      observe(element: Element) {
        this.entry.observed.push(element);
      }
      disconnect() {
        this.entry.disconnected = true;
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Gives an element the sizes and scroll positions the browser would measure. */
function measure(element: Element, values: Record<string, number>) {
  for (const [name, value] of Object.entries(values))
    Object.defineProperty(element, name, { configurable: true, writable: true, value });
}

const resize = () => act(() => observers.forEach(({ callback }) => callback([], {} as ResizeObserver)));

const viewportOf = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-part='viewport']")!;
const more = (viewport: HTMLElement) =>
  ["top", "right", "bottom", "left"].map((side) => viewport.style.getPropertyValue(`--scroll-area-more-${side}`));

test("a frame around a labelled viewport around its content: vertical, faded, wheel-friendly, nothing to scroll yet", () => {
  const { container } = render(
    <ScrollArea label="Messages">
      <p>One</p>
    </ScrollArea>,
  );
  const frame = container.firstElementChild!;
  expect(frame.hasAttribute("data-scroll-area")).toBe(true);
  expect(frame.hasAttribute("data-variant")).toBe(false);
  const viewport = viewportOf(container);
  expect(viewport.getAttribute("role")).toBe("region");
  expect(viewport.getAttribute("aria-label")).toBe("Messages");
  expect(viewport.getAttribute("data-orientation")).toBe("vertical");
  expect(viewport.hasAttribute("data-fade")).toBe(true);
  // The page's smooth scrolling lets it scroll under the wheel.
  expect(viewport.hasAttribute("data-lenis-prevent")).toBe(true);
  // Nothing to scroll: not in the tab order.
  expect(viewport.hasAttribute("tabindex")).toBe(false);
  const content = viewport.firstElementChild!;
  expect(content.getAttribute("data-part")).toBe("content");
  expect(content.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(content.textContent).toBe("One");
  // It watches its viewport and its content for size changes.
  expect(observers[0]!.observed).toEqual([viewport, content]);
});

test("once it scrolls: a tab stop, and faded only on the sides it can still scroll toward", () => {
  const { container, unmount } = render(<ScrollArea label="Messages">One</ScrollArea>);
  const viewport = viewportOf(container);
  measure(viewport, { scrollHeight: 600, clientHeight: 200, scrollTop: 0, scrollWidth: 100, clientWidth: 100 });
  resize();
  expect(viewport.tabIndex).toBe(0);
  expect(more(viewport)).toEqual(["0", "0", "1", "0"]);
  measure(viewport, { scrollTop: 200 });
  fireEvent.scroll(viewport);
  expect(more(viewport)).toEqual(["1", "0", "1", "0"]);
  measure(viewport, { scrollTop: 400 });
  fireEvent.scroll(viewport);
  expect(more(viewport)).toEqual(["1", "0", "0", "0"]);
  // Fits again: out of the tab order.
  measure(viewport, { scrollHeight: 200, scrollTop: 0 });
  resize();
  expect(viewport.hasAttribute("tabindex")).toBe(false);
  unmount();
  expect(observers[0]!.disconnected).toBe(true);
});

test("across, left to right and right to left; the scrollbars' room kept clear of the fade", () => {
  const { container } = render(
    <ScrollArea label="Cards" orientation="horizontal">
      One
    </ScrollArea>,
  );
  const viewport = viewportOf(container);
  expect(viewport.getAttribute("data-orientation")).toBe("horizontal");
  expect(viewport.firstElementChild!.getAttribute("data-direction")).toBe("left-to-right");
  measure(viewport, {
    scrollHeight: 100,
    clientHeight: 83,
    offsetHeight: 100,
    scrollWidth: 900,
    clientWidth: 300,
    offsetWidth: 300,
    clientLeft: 0,
    scrollLeft: 100,
  });
  resize();
  // Only across counts for this one: the bottom never fades.
  expect(more(viewport)).toEqual(["0", "1", "0", "1"]);
  expect(viewport.style.getPropertyValue("--scroll-area-gutter-bottom")).toBe("17px");
  expect(viewport.style.getPropertyValue("--scroll-area-gutter-left")).toBe("0px");
  expect(viewport.style.getPropertyValue("--scroll-area-gutter-right")).toBe("0px");
  viewport.style.direction = "rtl";
  // Right to left, scrolling goes negative from the right edge.
  measure(viewport, { scrollLeft: 0 });
  fireEvent.scroll(viewport);
  expect(more(viewport)).toEqual(["0", "0", "0", "1"]);
  measure(viewport, { scrollLeft: -600 });
  fireEvent.scroll(viewport);
  expect(more(viewport)).toEqual(["0", "1", "0", "0"]);
});

test("both ways: every side, and a vertical scrollbar's room on its side", () => {
  const { container } = render(
    <ScrollArea label="Map" orientation="both">
      One
    </ScrollArea>,
  );
  const viewport = viewportOf(container);
  expect(viewport.firstElementChild!.getAttribute("data-direction")).toBe("top-to-bottom");
  measure(viewport, {
    scrollHeight: 900,
    clientHeight: 283,
    offsetHeight: 300,
    scrollTop: 10,
    scrollWidth: 900,
    clientWidth: 283,
    offsetWidth: 300,
    clientLeft: 17,
    scrollLeft: -10,
  });
  viewport.style.direction = "rtl";
  resize();
  expect(more(viewport)).toEqual(["1", "1", "1", "1"]);
  expect(viewport.style.getPropertyValue("--scroll-area-gutter-left")).toBe("17px");
  expect(viewport.style.getPropertyValue("--scroll-area-gutter-right")).toBe("0px");
});

test("a vertical wheel scrolls one that only scrolls across, while it can; then the page takes it", () => {
  const { container, rerender } = render(
    <ScrollArea label="Cards" orientation="horizontal">
      One
    </ScrollArea>,
  );
  const viewport = viewportOf(container);
  measure(viewport, { scrollWidth: 900, clientWidth: 300, scrollLeft: 0 });
  const scrollBy = vi.fn();
  viewport.scrollBy = scrollBy;
  const wheel = (init: WheelEventInit) => {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, ...init });
    viewport.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(wheel({ deltaY: 40 })).toBe(true);
  expect(scrollBy).toHaveBeenLastCalledWith({ left: 40 });
  // Already across (a trackpad), or toward a side it can't scroll to: left alone.
  expect(wheel({ deltaX: 30, deltaY: 10 })).toBe(false);
  expect(wheel({ deltaY: -40 })).toBe(false);
  measure(viewport, { scrollLeft: 600 });
  expect(wheel({ deltaY: 40 })).toBe(false);
  expect(wheel({ deltaY: -40 })).toBe(true);
  expect(scrollBy).toHaveBeenLastCalledWith({ left: -40 });
  // Right to left, down scrolls toward the end, to the left.
  viewport.style.direction = "rtl";
  measure(viewport, { scrollLeft: -100 });
  expect(wheel({ deltaY: 40 })).toBe(true);
  expect(scrollBy).toHaveBeenLastCalledWith({ left: -40 });
  scrollBy.mockClear();
  // One that scrolls down leaves the wheel to the browser.
  rerender(<ScrollArea label="Cards">One</ScrollArea>);
  expect(wheel({ deltaY: 40 })).toBe(false);
  expect(scrollBy).not.toHaveBeenCalled();
});

test("no fade when told; snapping to its children, on its axes", () => {
  const { container, rerender } = render(
    <ScrollArea label="Cards" orientation="horizontal" fade={false} snap="mandatory" snapAlign="center">
      One
    </ScrollArea>,
  );
  const viewport = () => viewportOf(container);
  expect(viewport().hasAttribute("data-fade")).toBe(false);
  expect(viewport().style.getPropertyValue("--scroll-area-snap")).toBe("x mandatory");
  expect(viewport().style.getPropertyValue("--scroll-area-snap-align")).toBe("center");
  rerender(
    <ScrollArea label="Cards" snap="proximity">
      One
    </ScrollArea>,
  );
  expect(viewport().style.getPropertyValue("--scroll-area-snap")).toBe("y proximity");
  expect(viewport().style.getPropertyValue("--scroll-area-snap-align")).toBe("start");
  rerender(
    <ScrollArea label="Cards" orientation="both" snap="proximity">
      One
    </ScrollArea>,
  );
  expect(viewport().style.getPropertyValue("--scroll-area-snap")).toBe("both proximity");
  rerender(<ScrollArea label="Cards">One</ScrollArea>);
  expect(viewport().style.getPropertyValue("--scroll-area-snap")).toBe("none");
});

test("its layout goes to its content, with the content's own part over it; the rest to its frame", () => {
  const { container } = render(
    <ScrollArea
      label="Messages"
      variant="outlined"
      direction="left-to-right"
      justify="start"
      align="stretch"
      textAlign="start"
      wrap="wrap"
      gap={8}
      padding={16}
      content={{ gap: 12, className: "own" }}
    >
      One
    </ScrollArea>,
  );
  const frame = container.firstElementChild!;
  const content = viewportOf(container).firstElementChild!;
  expect(frame.getAttribute("data-variant")).toBe("outlined");
  for (const name of ["data-direction", "data-justify", "data-align", "data-text-align", "data-wrap", "data-padding"])
    expect(frame.hasAttribute(name)).toBe(false);
  expect(content.getAttribute("data-direction")).toBe("left-to-right");
  expect(content.getAttribute("data-justify")).toBe("start");
  expect(content.getAttribute("data-align")).toBe("stretch");
  expect(content.getAttribute("data-text-align")).toBe("start");
  expect(content.getAttribute("data-wrap")).toBe("wrap");
  expect(content.getAttribute("data-padding")).toBe("16");
  expect(content.getAttribute("data-gap")).toBe("12");
  expect(content.classList).toContain("own");
  // Its content takes the frame's look, as a part inside it.
  expect(content.hasAttribute("data-variant")).toBe(false);
});

test("its style: the library's scrollbars, the fade masked off the scrollbars, the focus ring on the frame", () => {
  const sheet = compiledStyle("scroll-area");
  expect(sheet).toMatch(/\[data-orientation=vertical\][^{]*\{[^}]*overflow-y: auto/);
  expect(sheet).toMatch(/\[data-orientation=horizontal\][^{]*\{[^}]*overflow-x: auto/);
  expect(sheet).toContain("overscroll-behavior: contain");
  expect(sheet).toContain("mask-composite: add, add, add, intersect, add");
  expect(sheet).toContain("scroll-snap-type: var(--scroll-area-snap)");
  expect(sheet).toContain("scroll-snap-align: var(--scroll-area-snap-align)");
  // The viewport's corners inside the frame's border.
  expect(sheet).toContain("max(0px, calc(var(--corner-radius) - var(--box-border-thickness)))");
  expect(sheet).toMatch(
    /:has\([^)]*:focus-visible\)[^{]*\{[^}]*outline: var\(--focus-thickness\) solid var\(--focus-color\)/,
  );
});

test("it builds on Box: every base property reaches its frame (its layout its content) and wins", () => {
  buildsOnBox(
    (base) => (
      <ScrollArea label="Messages" {...(base as Partial<ScrollAreaProperties>)}>
        One
      </ScrollArea>
    ),
    (container) => container.querySelector("[data-scroll-area]")!,
    { without: ["direction", "justify", "align", "textAlign", "wrap", "gap", "padding"] },
  );
});

test("its frame is a layout box, enabled like every box nothing presses, unless given a state", () => {
  followsThePointer(
    (base) => <ScrollArea label="Messages" {...(base as Partial<ScrollAreaProperties>)} />,
    (container) => container.firstElementChild!,
  );
});
