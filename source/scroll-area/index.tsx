"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { ScrollAreaProperties } from "@sharadox/graphical-user-interface-web-library/scroll-area/type";
import styles from "./index.module.scss";

/** The axis CSS snaps along, for each orientation. */
const SNAP_AXIS = { vertical: "y", horizontal: "x", both: "both" } as const;

/** How far a side must still be to count as more to scroll (a fraction of a pixel is rounding). */
const NEAR = 1;

/** Whether a viewport reads right to left: its inline start is on the right, and scrolling across goes negative. */
const rightToLeft = (viewport: HTMLElement) => getComputedStyle(viewport).direction === "rtl";

/**
 * A box that scrolls on its own: down (`vertical`, the default), across (`horizontal`) or `both`, in the library's
 * scrollbars (the interface's style sheet draws every one). The sides it can still scroll toward fade out (`fade`, on
 * by default), showing there is more; the scrollbars stay clear of the fade. It scrolls under the mouse wheel (the
 * page's smooth scrolling lets it through), and one that scrolls only across takes the wheel's turns down as well
 * while it can still scroll that way, then leaves them to the page. Once its content overflows it is a stop in the tab
 * order, a region named by its `label`, so the keyboard scrolls it too (its focus ring on its frame). It can `snap` to
 * its content's children as it scrolls (`snapAlign`).
 *
 * It is a frame around a viewport around its content. It builds on Box: every base property goes to the frame (no
 * variant by default: a layout box) and wins, but its layout (direction, justify, align, text alignment, wrap, gap,
 * padding), which goes to its content (top to bottom, or left to right when it scrolls across, centered like every
 * box); its part `content` takes the frame's look, then its own. Give the frame its largest size (`maxBlockSize`) to
 * make it scroll.
 *
 * @example
 * <ScrollArea label="Messages" style={{ maxBlockSize: 320 }} gap={8} padding={16} align="stretch">…</ScrollArea>
 * <ScrollArea label="Projects" orientation="horizontal" snap="mandatory" gap={16}>{cards}</ScrollArea>
 */
export function ScrollArea(properties: ScrollAreaProperties) {
  const {
    label,
    orientation = "vertical",
    fade = true,
    snap,
    snapAlign = "start",
    content,
    direction,
    justify,
    align,
    textAlign,
    wrap,
    gap,
    padding,
    className,
    children,
    ...base
  } = properties;
  const viewport = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const element = viewport.current!;
    const down = orientation !== "horizontal";
    const across = orientation !== "vertical";
    const update = () => {
      const { scrollTop, scrollHeight, clientHeight, scrollWidth, clientWidth, offsetHeight, offsetWidth } = element;
      const turned = rightToLeft(element);
      // How far it has scrolled from its inline start, and how far it can.
      const inline = turned ? -element.scrollLeft : element.scrollLeft;
      const inlineEnd = inline < scrollWidth - clientWidth - NEAR;
      const inlineStart = inline > NEAR;
      const sides = {
        top: down && scrollTop > NEAR,
        bottom: down && scrollTop < scrollHeight - clientHeight - NEAR,
        left: across && (turned ? inlineEnd : inlineStart),
        right: across && (turned ? inlineStart : inlineEnd),
      };
      for (const [side, more] of Object.entries(sides))
        element.style.setProperty(`--scroll-area-more-${side}`, more ? "1" : "0");
      // The scrollbars' room, which the fade leaves alone: the vertical one's on whichever side it sits.
      const vertical = offsetWidth - clientWidth;
      const left = Math.min(element.clientLeft, vertical);
      element.style.setProperty("--scroll-area-gutter-left", `${left}px`);
      element.style.setProperty("--scroll-area-gutter-right", `${vertical - left}px`);
      element.style.setProperty("--scroll-area-gutter-bottom", `${offsetHeight - clientHeight}px`);
      setScrollable((down && scrollHeight > clientHeight) || (across && scrollWidth > clientWidth));
    };
    // The wheel's turns down scroll one that only scrolls across, while it can still go that way.
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const turned = rightToLeft(element);
      const inline = turned ? -element.scrollLeft : element.scrollLeft;
      const room = event.deltaY > 0 ? element.scrollWidth - element.clientWidth - inline : inline;
      if (room < NEAR) return;
      event.preventDefault();
      element.scrollBy({ left: turned ? -event.deltaY : event.deltaY });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(element.firstElementChild!);
    element.addEventListener("scroll", update, { passive: true });
    if (orientation === "horizontal") element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
      element.removeEventListener("wheel", wheel);
    };
  }, [orientation]);
  const layout = { direction, justify, align, textAlign, wrap, gap, padding };
  return (
    <Box {...defined(base)} data-scroll-area="" className={classNames(styles.area, className)}>
      <div
        ref={viewport}
        data-part="viewport"
        role="region"
        aria-label={label}
        {...(scrollable && { tabIndex: 0 })}
        data-orientation={orientation}
        {...(fade && { "data-fade": "" })}
        data-lenis-prevent=""
        className={styles.viewport}
        style={
          {
            "--scroll-area-snap": snap ? `${SNAP_AXIS[orientation]} ${snap}` : "none",
            "--scroll-area-snap-align": snapAlign,
          } as CSSProperties
        }
      >
        <Box
          direction={orientation === "horizontal" ? "left-to-right" : "top-to-bottom"}
          {...insidePartProperties(base, { ...layout, ...content })}
          data-part="content"
          className={classNames(styles.content, content?.className)}
        >
          {children}
        </Box>
      </div>
    </Box>
  );
}
