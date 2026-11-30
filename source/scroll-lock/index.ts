"use client";
import { useEffect, useLayoutEffect } from "react";

/** How many pieces hold the page still now (a dialog opened from the phone menu: both, for a moment). */
let holders = 0;
/** The page's own overflow before the first holder took it, given back when the last lets go. */
let previousOverflow = "";
/** Whether the scrollbar's room was kept by the lock (not by the page itself). */
let keptGutter = false;

/**
 * Holds the page still while `locked` (a modal dialog, the phone menu: anything over the whole screen): its root
 * stops scrolling, and the room its scrollbar took stays (`scrollbar-gutter: stable`), so nothing behind moves
 * sideways. Measured before the page is held (a layout effect), given back after the other effects let go (an
 * effect), so another lock clearing the page's overflow first (the phone menu's own, `@sharadox/menu-web-library`)
 * never lets the page move while one still holds it. Several at once: the page moves again when the last lets go. A
 * page whose scrollbar takes no room (none, or one drawn over it), or that keeps its gutter itself, keeps it as it is.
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
      const gutter = getComputedStyle(root).getPropertyValue("scrollbar-gutter");
      if (innerWidth > root.clientWidth && (gutter === "" || gutter === "auto")) {
        root.style.setProperty("scrollbar-gutter", "stable");
        keptGutter = true;
      }
    }
    root.style.overflow = "hidden";
  }, [locked]);
  useEffect(() => {
    if (!locked) return;
    return () => {
      const root = document.documentElement;
      // Another holder still holds it: held again, whatever was cleared meanwhile.
      if (--holders > 0) {
        root.style.overflow = "hidden";
        return;
      }
      root.style.overflow = previousOverflow;
      if (!keptGutter) return;
      keptGutter = false;
      root.style.removeProperty("scrollbar-gutter");
    };
  }, [locked]);
}
