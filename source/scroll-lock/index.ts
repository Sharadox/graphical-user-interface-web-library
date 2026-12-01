"use client";
import { useEffect, useLayoutEffect } from "react";

/** How many pieces hold the page still now (a dialog opened from the phone menu: both, for a moment). */
let holders = 0;
/** The page's own overflow before the first holder took it, given back when the last lets go. */
let previousOverflow = "";
/** Whether the page shows a scrollbar taking room, kept drawn while it is held. */
let keptScrollbar = false;
/** Where the page was scrolled to when it was taken. */
let place = { top: 0, left: 0 };
/** Where the last finger touching the page was. */
let finger: { x: number; y: number } | undefined;

/** Whether an element scrolls on its own along an axis (its overflow lets it, and its content is larger). */
function scrolls(element: Element, axis: "x" | "y"): boolean {
  const overflow = getComputedStyle(element)[axis === "y" ? "overflowY" : "overflowX"];
  if (overflow !== "auto" && overflow !== "scroll") return false;
  return axis === "y" ? element.scrollHeight > element.clientHeight : element.scrollWidth > element.clientWidth;
}

/** Whether an element can still scroll by `delta` along an axis (toward its end when positive). */
function canScroll(element: Element, axis: "x" | "y", delta: number): boolean {
  if (!scrolls(element, axis)) return false;
  const [position, size, client] =
    axis === "y"
      ? [element.scrollTop, element.scrollHeight, element.clientHeight]
      : [Math.abs(element.scrollLeft), element.scrollWidth, element.clientWidth];
  return delta > 0 ? position + client < size - 1 : position > 0;
}

/** Whether a box of its own, from `target` up to the page, takes a move of `x` across and `y` down. */
function takenInside(target: EventTarget | null, x: number, y: number): boolean {
  const page = document.documentElement;
  for (let element = target as Element | null; element && element !== page; element = element.parentElement)
    if ((y !== 0 && canScroll(element, "y", y)) || (x !== 0 && canScroll(element, "x", x))) return true;
  return false;
}

/**
 * A move the page would take: refused, and marked so a smooth scrolling that moves the page itself on the wheel and
 * the finger (Lenis, through `@sharadox/scroll-web-library`) leaves it alone too.
 */
function refuse(event: Event) {
  event.preventDefault();
  Object.assign(event, { lenisStopPropagation: true });
}

/** The wheel over the page: it moves only a box of its own that can still scroll that way, never the page. */
function onWheel(event: WheelEvent) {
  if (!takenInside(event.target, event.deltaX, event.deltaY)) refuse(event);
}

function onTouchStart(event: TouchEvent) {
  const touch = event.touches[0];
  finger = touch && { x: touch.clientX, y: touch.clientY };
}

/** A finger moving over the page: likewise (moving up scrolls down). */
function onTouchMove(event: TouchEvent) {
  const touch = event.touches[0];
  if (!touch || !finger) return;
  const x = finger.x - touch.clientX;
  const y = finger.y - touch.clientY;
  finger = { x: touch.clientX, y: touch.clientY };
  if (!takenInside(event.target, x, y)) refuse(event);
}

/** Anything else that moves the page (its scrollbar dragged, a key, a script) is undone at once. */
function onScroll() {
  if (scrollY !== place.top || scrollX !== place.left)
    scrollTo({ top: place.top, left: place.left, behavior: "instant" });
}

const listeners = [
  ["wheel", onWheel],
  ["touchstart", onTouchStart],
  ["touchmove", onTouchMove],
  ["scroll", onScroll],
] as const;

/**
 * Holds the page still while `locked` (a modal dialog, the phone menu: anything over the whole screen), so nothing
 * behind moves, sideways either. A page whose scrollbar takes room keeps it, drawn as ever (its track, its line, its
 * thumb where it is), never an empty strip: its root is marked `data-scroll-locked="scrollbar"`, which the interface's
 * style sheet keeps scrolling whatever hides its overflow (the phone menu's own lock, `@sharadox/menu-web-library`),
 * and the page itself doesn't move: the wheel and a moving finger only scroll a box of their own that can still
 * scroll that way (a dialog's panel, a list), and anything else that moves it (its scrollbar dragged, a key, a
 * script) is undone at once. A page whose scrollbar takes no room (none, or one drawn over it) is simply held by its
 * overflow (`data-scroll-locked=""`). Measured before the page is held (a layout effect), given back after the other
 * effects let go (an effect), so another lock clearing the page's overflow first never lets the page move while one
 * still holds it. Several at once: the page moves again when the last lets go.
 *
 * @example
 * useScrollLock(open || leaving);
 */
export function useScrollLock(locked: boolean): void {
  useLayoutEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    if (holders++ === 0) {
      previousOverflow = root.style.overflow;
      keptScrollbar = innerWidth > root.clientWidth;
      root.setAttribute("data-scroll-locked", keptScrollbar ? "scrollbar" : "");
      if (keptScrollbar) {
        place = { top: scrollY, left: scrollX };
        for (const [type, listener] of listeners)
          addEventListener(type, listener as EventListener, { capture: true, passive: false });
      }
    }
    if (!keptScrollbar) root.style.overflow = "hidden";
  }, [locked]);
  useEffect(() => {
    if (!locked) return;
    return () => {
      const root = document.documentElement;
      // Another holder still holds it: held again, whatever was cleared meanwhile.
      if (--holders > 0) {
        if (!keptScrollbar) root.style.overflow = "hidden";
        return;
      }
      root.removeAttribute("data-scroll-locked");
      finger = undefined;
      if (keptScrollbar)
        for (const [type, listener] of listeners)
          removeEventListener(type, listener as EventListener, { capture: true });
      else root.style.overflow = previousOverflow;
    };
  }, [locked]);
}
