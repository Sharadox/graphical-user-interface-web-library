"use client";
import { useEffect, useLayoutEffect } from "react";

/** How many pieces hold the page still now (a dialog opened from the phone menu: both, for a moment). */
let holders = 0;
/** The stand-in drawing the scrollbar's line along the gutter, while the page's scrollbar takes room. */
let line: HTMLElement | undefined;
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

/** A script moving the page anyway (its overflow hidden still lets one) is undone at once. */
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

/** Whether a computed color is see-through (none set, in any of the ways a browser writes it). */
const seeThrough = (color: string) => !color || color === "transparent" || /[,/]\s*0\s*\)$/.test(color);

/**
 * The page's own color, which the browser paints its gutter with: the root's background when it has one, else the
 * body's (which the browser takes for the page's when the root has none), else the browser's own (`Canvas`).
 */
function canvasColor(): string {
  for (const element of [document.documentElement, document.body]) {
    const color = getComputedStyle(element).backgroundColor;
    if (!seeThrough(color)) return color;
  }
  return "Canvas";
}

/** Whether the browser has the top layer's popovers. */
const hasPopover = (element: HTMLElement) => typeof element.showPopover === "function";

/**
 * The stand-in drawing the scrollbar's line along the gutter: out of reach of the pointer, assistive technologies and
 * the keyboard, in the top layer above what is open (in front of the rest of the page where there is none). It spans
 * what's left of the screen beside the gutter until it finds the gutter's side (the right, or the left in Firefox's
 * right-to-left pages), then draws its line along that edge.
 */
function standIn(): HTMLElement {
  const element = document.createElement("div");
  element.setAttribute("data-scroll-lock-line", "");
  element.setAttribute("aria-hidden", "true");
  element.setAttribute("inert", "");
  element.setAttribute("popover", "manual");
  document.body.append(element);
  if (hasPopover(element)) element.showPopover();
  element.setAttribute("data-scroll-lock-line", element.getBoundingClientRect().left > 0 ? "left" : "right");
  return element;
}

/**
 * The stand-in, shown again above whatever entered the top layer with the lock (a modal dialog and its backdrop, the
 * phone menu), once their own effects have run.
 */
function raise() {
  if (!line || !hasPopover(line)) return;
  line.hidePopover();
  line.showPopover();
}

/**
 * Holds the page still while `locked` (a modal dialog, the phone menu: anything over the whole screen), so nothing
 * behind moves, sideways either. Its root is marked `data-scroll-locked` (`"scrollbar"` when the page's scrollbar
 * takes room, `""` when it takes none: none, or one drawn over the page), which the interface's style sheet holds by
 * its overflow, hidden whatever else clears the root's own (the phone menu's own lock,
 * `@sharadox/menu-web-library`), its gutter kept (`scrollbar-gutter: stable`, only where the scrollbar takes room: overlay scrollbars get no empty strip) so nothing moves: no scrollbar to drag,
 * no key or click scrolls it, nothing to undo. The gutter keeps the scrollbar's track look without its thumb: the
 * root's background (the only thing a browser paints there) takes the track's color over the page's own (measured as
 * it is taken, `--scroll-lock-canvas-color`), and a stand-in (`data-scroll-lock-line`, aria-hidden, inert, in the top
 * layer) draws the scrollbar's line along it, just inside the screen (a browser paints nothing else in the gutter).
 * The wheel and a moving finger only scroll a box of their own that can still scroll that way (a dialog's panel, a
 * list), never the page (a phone's browser scrolls a page whose overflow is hidden, and a smooth scrolling moves it by
 * script), and a script moving it anyway is undone at once. Measured before the page is held (a layout effect), given
 * back after the other effects let go (an effect). Several at once: the page moves again when the last lets go.
 *
 * @example
 * useScrollLock(open || leaving);
 */
export function useScrollLock(locked: boolean): void {
  useLayoutEffect(() => {
    if (!locked || holders++ > 0) return;
    const root = document.documentElement;
    const gutter = innerWidth > root.clientWidth;
    place = { top: scrollY, left: scrollX };
    if (gutter) root.style.setProperty("--scroll-lock-canvas-color", canvasColor());
    root.setAttribute("data-scroll-locked", gutter ? "scrollbar" : "");
    if (gutter) line = standIn();
    for (const [type, listener] of listeners)
      addEventListener(type, listener as EventListener, { capture: true, passive: false });
  }, [locked]);
  useEffect(() => {
    if (!locked) return;
    queueMicrotask(raise);
    return () => {
      if (--holders > 0) return;
      const root = document.documentElement;
      root.removeAttribute("data-scroll-locked");
      root.style.removeProperty("--scroll-lock-canvas-color");
      line?.remove();
      line = undefined;
      finger = undefined;
      for (const [type, listener] of listeners) removeEventListener(type, listener as EventListener, { capture: true });
    };
  }, [locked]);
}
