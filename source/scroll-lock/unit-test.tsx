import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useEffect } from "react";
import { useScrollLock } from "@sharadox/graphical-user-interface-web-library/scroll-lock";

const root = document.documentElement;
const locked = () => root.getAttribute("data-scroll-locked");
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
  Reflect.deleteProperty(root, "clientWidth");
  Reflect.deleteProperty(window, "scrollY");
  Reflect.deleteProperty(window, "scrollX");
  root.style.removeProperty("overflow");
  document.body.replaceChildren();
});

function Holder({ locked }: { locked: boolean }) {
  useScrollLock(locked);
  return null;
}

test("holds the page still while locked, its scrollbar still drawn (its track, its line, its thumb), and lets it go after", () => {
  width(1024, 1009);
  scrolled(300);
  root.style.overflow = "clip";
  const { rerender } = render(<Holder locked={false} />);
  expect(locked()).toBeNull();
  rerender(<Holder locked />);
  // The page keeps its own scrollbar, which the style sheet keeps drawn whatever hides the page's overflow
  // (`data-scroll-locked="scrollbar"`): nothing moves, and its gutter is never an empty strip. Its overflow is left as
  // it was.
  expect(locked()).toBe("scrollbar");
  expect(root.style.overflow).toBe("clip");
  // The wheel over the page (or over a box that can't scroll that way) doesn't scroll it, nor does a smooth scrolling
  // that takes the wheel itself (Lenis skips an event marked `lenisStopPropagation`).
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
  // Anything else that moves it (its scrollbar dragged, a key, a script) is undone at once, without smoothing.
  scrolled(340);
  fireEvent.scroll(window);
  expect(scrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: "instant" });
  scrollTo.mockClear();
  scrolled(300);
  fireEvent.scroll(window);
  expect(scrollTo).not.toHaveBeenCalled();
  rerender(<Holder locked={false} />);
  // Let go: the page scrolls again.
  expect(locked()).toBeNull();
  expect(root.style.overflow).toBe("clip");
  expect(wheel(document.body, 120)).toBe(true);
  scrolled(500);
  fireEvent.scroll(window);
  expect(scrollTo).not.toHaveBeenCalled();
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

test("a page whose scrollbar takes no room (none, or drawn over it) is simply held: its overflow hidden", () => {
  width(1024, 1024);
  const { rerender } = render(<Holder locked />);
  expect(root.style.overflow).toBe("hidden");
  expect(locked()).toBe("");
  rerender(<Holder locked={false} />);
  expect(root.style.overflow).toBe("");
  expect(locked()).toBeNull();
});

test("several holders at once: the page stays still until the last lets go, whatever another lock cleared", () => {
  width(1024, 1009);
  // Another lock that clears the page's overflow as it lets go (the phone menu's own), before this one does.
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
  // The menu closes as the dialog opens, in one go.
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked />
    </>,
  );
  expect(locked()).toBe("scrollbar");
  expect(wheel(document.body, 120)).toBe(false);
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked={false} />
    </>,
  );
  expect(locked()).toBeNull();
  expect(wheel(document.body, 120)).toBe(true);
  // Without a scrollbar, the page is held by its overflow, given back by the last.
  width(1024, 1024);
  rerender(
    <>
      <Menu locked />
      <Holder locked />
    </>,
  );
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked />
    </>,
  );
  expect(root.style.overflow).toBe("hidden");
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked={false} />
    </>,
  );
  expect(root.style.overflow).toBe("");
});
