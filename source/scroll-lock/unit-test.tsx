import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useEffect } from "react";
import { useScrollLock } from "@sharadox/graphical-user-interface-web-library/scroll-lock";

const root = document.documentElement;
const locked = () => root.getAttribute("data-scroll-locked");
/** The stand-in drawing the scrollbar's line along the gutter while the page is held. */
const line = () => document.querySelector<HTMLElement>("[data-scroll-lock-line]");
/** The window's width and the root's, less its scrollbar. */
const width = (inner: number, client: number) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: inner });
  Object.defineProperty(root, "clientWidth", { configurable: true, value: client });
};
/** Where the page is scrolled to. */
const scrolled = (top: number, left = 0) => {
  Object.defineProperty(window, "scrollY", { configurable: true, value: top });
  Object.defineProperty(window, "scrollX", { configurable: true, value: left });
};
/** A wheel turn (or a finger moving) over `target`: whether the page let it scroll. */
const wheel = (target: Element, deltaY: number, deltaX = 0) =>
  fireEvent(target, new WheelEvent("wheel", { deltaY, deltaX, bubbles: true, cancelable: true }));
/** A box of its own that scrolls down, `top` pixels from its top, out of 100 it could. */
function scroller(top: number, overflow = "auto") {
  const element = document.createElement("div");
  element.style.overflowY = overflow;
  Object.defineProperty(element, "scrollHeight", { configurable: true, value: 300 });
  Object.defineProperty(element, "clientHeight", { configurable: true, value: 200 });
  element.scrollTop = top;
  const inside = element.appendChild(document.createElement("p"));
  document.body.append(element);
  return inside;
}

const scrollTo = vi.fn();
beforeEach(() => {
  vi.stubGlobal("scrollTo", scrollTo);
  scrollTo.mockClear();
  scrolled(0);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(root, "clientWidth");
  Reflect.deleteProperty(window, "scrollY");
  Reflect.deleteProperty(window, "scrollX");
  Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
  Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
  root.removeAttribute("style");
  document.body.removeAttribute("style");
  document.body.replaceChildren();
});

function Holder({ locked }: { locked: boolean }) {
  useScrollLock(locked);
  return null;
}

test("holds the page still while locked, its gutter kept with the track's look and line, and lets it go after", () => {
  width(1024, 1009);
  scrolled(300);
  document.body.style.backgroundColor = "rgb(1, 2, 3)";
  const { rerender } = render(<Holder locked={false} />);
  expect(locked()).toBeNull();
  expect(line()).toBeNull();
  rerender(<Holder locked />);
  // The page can't scroll at all (the interface's style sheet hides its overflow on `data-scroll-locked`, its gutter
  // kept stable so nothing moves): no scrollbar, no thumb, nothing to drag, no key to scroll it. Its gutter takes the
  // track's look: its background, the track's color over the page's own (measured as it was taken, the body's when
  // the root has none), and a stand-in drawing its line.
  expect(locked()).toBe("scrollbar");
  expect(root.style.getPropertyValue("--scroll-lock-canvas-color")).toBe("rgb(1, 2, 3)");
  const stand = line()!;
  expect(stand.getAttribute("aria-hidden")).toBe("true");
  expect(stand.hasAttribute("inert")).toBe(true);
  expect(stand.getAttribute("popover")).toBe("manual");
  // The gutter on the right (where the stand-in, spanning what's left of the screen, starts at its left edge).
  expect(stand.getAttribute("data-scroll-lock-line")).toBe("right");
  // The wheel over the page (or over a box that can't scroll that way) doesn't scroll it, nor does a smooth scrolling
  // that moves the page by script on the wheel (Lenis skips an event marked `lenisStopPropagation`).
  expect(wheel(document.body, 120)).toBe(false);
  const marked = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
  document.body.dispatchEvent(marked);
  expect((marked as WheelEvent & { lenisStopPropagation?: boolean }).lenisStopPropagation).toBe(true);
  const inside = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
  scroller(50).dispatchEvent(inside);
  expect((inside as WheelEvent & { lenisStopPropagation?: boolean }).lenisStopPropagation).toBeUndefined();
  // A box of its own that can still scroll that way takes it; at its end, the page doesn't.
  expect(wheel(scroller(50), 120)).toBe(true);
  expect(wheel(scroller(50), -120)).toBe(true);
  expect(wheel(scroller(100), 120)).toBe(false);
  expect(wheel(scroller(0), -120)).toBe(false);
  // One that doesn't scroll (its overflow visible) doesn't count.
  expect(wheel(scroller(50, "visible"), 120)).toBe(false);
  // A script moving it anyway is undone at once, without smoothing.
  scrolled(340);
  fireEvent.scroll(window);
  expect(scrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: "instant" });
  scrollTo.mockClear();
  scrolled(300);
  fireEvent.scroll(window);
  expect(scrollTo).not.toHaveBeenCalled();
  rerender(<Holder locked={false} />);
  // Let go: the page scrolls again, its gutter and the stand-in gone.
  expect(locked()).toBeNull();
  expect(root.style.getPropertyValue("--scroll-lock-canvas-color")).toBe("");
  expect(line()).toBeNull();
  expect(wheel(document.body, 120)).toBe(true);
  scrolled(500);
  fireEvent.scroll(window);
  expect(scrollTo).not.toHaveBeenCalled();
});

test("the page's own color under the gutter: the root's when it has one, else the body's, else the browser's", () => {
  width(1024, 1009);
  const color = () => root.style.getPropertyValue("--scroll-lock-canvas-color");
  root.style.backgroundColor = "rgb(9, 9, 9)";
  document.body.style.backgroundColor = "rgb(1, 2, 3)";
  const { rerender } = render(<Holder locked />);
  expect(color()).toBe("rgb(9, 9, 9)");
  rerender(<Holder locked={false} />);
  // See-through, in any of the ways a browser writes it, it counts as none.
  for (const none of ["transparent", "rgba(0, 0, 0, 0)", "rgb(0 0 0 / 0)"]) {
    root.style.backgroundColor = none;
    rerender(<Holder locked />);
    expect(color()).toBe("rgb(1, 2, 3)");
    rerender(<Holder locked={false} />);
  }
  root.style.backgroundColor = "";
  document.body.style.backgroundColor = "";
  rerender(<Holder locked />);
  expect(color()).toBe("Canvas");
});

test("the stand-in follows the gutter's side, and rises above every top-layer piece opened with the lock", async () => {
  width(1024, 1009);
  const shown = new Set<Element>();
  const order: string[] = [];
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      shown.add(this);
      order.push("show");
    },
    hidePopover(this: HTMLElement) {
      shown.delete(this);
      order.push("hide");
    },
  });
  // Spanning what's left of the screen beside the gutter, it starts after a gutter on the left (Firefox's, in a
  // right-to-left page).
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(15, 0, 1009, 768));
  // A dialog opened with the lock enters the top layer after it (its own effect): the stand-in, shown again once
  // they all ran, comes back above it and its backdrop.
  function Dialog({ open }: { open: boolean }) {
    useScrollLock(open);
    useEffect(() => {
      if (open) order.push("dialog");
    }, [open]);
    return null;
  }
  const { rerender } = render(<Dialog open />);
  expect(line()!.getAttribute("data-scroll-lock-line")).toBe("left");
  expect(order).toEqual(["show", "dialog"]);
  await Promise.resolve();
  expect(order).toEqual(["show", "dialog", "hide", "show"]);
  expect(shown.has(line()!)).toBe(true);
  // Let go before it rose: nothing left to raise.
  rerender(<Dialog open={false} />);
  await Promise.resolve();
  expect(line()).toBeNull();
  rerender(<Dialog open />);
  rerender(<Dialog open={false} />);
  order.length = 0;
  await Promise.resolve();
  expect(order).toEqual([]);
});

test("a finger moving over the page doesn't scroll it either, unless a box of its own can still scroll that way", () => {
  width(1024, 1009);
  render(<Holder locked />);
  const touch = (target: Element, from: number, to: number, fromX = 0, toX = 0) => {
    fireEvent.touchStart(target, { touches: [{ clientY: from, clientX: fromX }] });
    return fireEvent.touchMove(target, { touches: [{ clientY: to, clientX: toX }], cancelable: true });
  };
  // Moving up scrolls down.
  expect(touch(document.body, 200, 100)).toBe(false);
  expect(touch(scroller(50), 200, 100)).toBe(true);
  expect(touch(scroller(100), 200, 100)).toBe(false);
  // Across: the page doesn't scroll across.
  expect(touch(document.body, 100, 100, 200, 100)).toBe(false);
  // A touch move without a start (or with no finger) is left alone.
  expect(fireEvent.touchMove(document.body, { touches: [], cancelable: true })).toBe(true);
});

test("a box that scrolls across takes the turns across it can still make", () => {
  width(1024, 1009);
  render(<Holder locked />);
  const element = document.createElement("div");
  element.style.overflowX = "scroll";
  Object.defineProperty(element, "scrollWidth", { configurable: true, value: 300 });
  Object.defineProperty(element, "clientWidth", { configurable: true, value: 200 });
  element.scrollLeft = 50;
  document.body.append(element);
  expect(wheel(element, 0, 120)).toBe(true);
  expect(wheel(element, 0, -120)).toBe(true);
  // Down, it can't: the page doesn't take it either.
  expect(wheel(element, 120)).toBe(false);
});

test("a page whose scrollbar takes no room (none, or drawn over it) is held the same, with no gutter to draw", () => {
  width(1024, 1024);
  const { rerender } = render(<Holder locked />);
  expect(locked()).toBe("");
  expect(line()).toBeNull();
  expect(root.style.getPropertyValue("--scroll-lock-canvas-color")).toBe("");
  // A phone's finger or wheel still doesn't move it (a phone's browser scrolls a page whose overflow is hidden).
  expect(wheel(document.body, 120)).toBe(false);
  rerender(<Holder locked={false} />);
  expect(locked()).toBeNull();
  expect(wheel(document.body, 120)).toBe(true);
});

test("several holders at once: the page stays still until the last lets go, whatever another lock cleared", () => {
  width(1024, 1009);
  // Another lock that clears the page's overflow as it lets go (the phone menu's own), before this one does: the
  // style sheet holds the page by its attribute, whatever the root's own style says.
  function Menu({ locked }: { locked: boolean }) {
    useEffect(() => {
      if (!locked) return;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = "";
      };
    }, [locked]);
    useScrollLock(locked);
    return null;
  }
  const { rerender } = render(
    <>
      <Menu locked />
      <Holder locked={false} />
    </>,
  );
  expect(locked()).toBe("scrollbar");
  const stand = line();
  // The menu closes as the dialog opens, in one go: one stand-in all along.
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked />
    </>,
  );
  expect(locked()).toBe("scrollbar");
  expect(line()).toBe(stand);
  expect(document.querySelectorAll("[data-scroll-lock-line]")).toHaveLength(1);
  expect(wheel(document.body, 120)).toBe(false);
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked={false} />
    </>,
  );
  expect(locked()).toBeNull();
  expect(line()).toBeNull();
  expect(wheel(document.body, 120)).toBe(true);
});
