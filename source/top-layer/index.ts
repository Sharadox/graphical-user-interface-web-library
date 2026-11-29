"use client";
import { useId, useLayoutEffect, type RefObject } from "react";
import { topLayerPosition } from "@sharadox/graphical-user-interface-web-library/top-layer-position";
import type { TopLayerPlacement } from "@sharadox/graphical-user-interface-web-library/top-layer-position/type";
import type { TopLayerOptions } from "@sharadox/graphical-user-interface-web-library/top-layer/type";

const ALIGNED_BELOW: TopLayerPlacement = { horizontal: "aligned", vertical: "end" };

/**
 * Puts a floating panel (a `popover="manual"` element: a list, a picker's panel, a tip) in the browser's top layer
 * while it is shown, so no ancestor that scrolls or clips can cut it, and keeps it by its anchor: its parent element,
 * right before it in the page, so screen readers and the keyboard meet it where they did. CSS anchor positioning
 * places it where supported (the panel's `position-area`, from the `panel` style mixin); elsewhere it gets fixed
 * coordinates from its anchor's box, again on every scroll and resize and whenever either changes size. Its margins
 * are the space between the two.
 *
 * @example
 * const panel = useRef<HTMLDivElement>(null);
 * useTopLayer(panel, open, { matchWidth: true });
 * return <div className={styles.anchor}><button>…</button>{open && <div ref={panel} popover="manual">…</div>}</div>;
 */
export function useTopLayer(
  panel: RefObject<HTMLElement | null>,
  shown: boolean,
  { placement = ALIGNED_BELOW, matchWidth = false }: TopLayerOptions = {},
): void {
  // A dashed name of its own, from React's id (which has characters a CSS name can't).
  const name = `--top-layer-${useId().replace(/[^\w-]/g, "")}`;
  const { horizontal, vertical } = placement;
  useLayoutEffect(() => {
    const element = panel.current;
    if (!shown || !element) return;
    const anchor = element.parentElement!;
    element.showPopover?.();
    const hide = () => {
      if (element.isConnected) element.hidePopover?.();
    };
    if (CSS.supports("anchor-name: --a")) {
      anchor.style.setProperty("anchor-name", name);
      element.style.setProperty("position-anchor", name);
      return () => {
        anchor.style.removeProperty("anchor-name");
        element.style.removeProperty("position-anchor");
        hide();
      };
    }
    const follow = () => {
      const around = anchor.getBoundingClientRect();
      if (matchWidth) element.style.setProperty("min-inline-size", `${around.width}px`);
      const own = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const margin = (side: "Top" | "Right" | "Bottom" | "Left") => parseFloat(style[`margin${side}`]) || 0;
      const { top, left } = topLayerPosition(
        around,
        {
          width: own.width + margin("Left") + margin("Right"),
          height: own.height + margin("Top") + margin("Bottom"),
        },
        { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
        { horizontal, vertical },
        getComputedStyle(anchor).direction === "rtl",
      );
      element.style.setProperty("top", `${top}px`);
      element.style.setProperty("left", `${left}px`);
    };
    follow();
    // Scrolling anywhere (a scroll doesn't bubble: caught on its way down) moves the anchor.
    addEventListener("scroll", follow, { capture: true, passive: true });
    addEventListener("resize", follow);
    const resized = new ResizeObserver(follow);
    resized.observe(anchor);
    resized.observe(element);
    return () => {
      removeEventListener("scroll", follow, { capture: true });
      removeEventListener("resize", follow);
      resized.disconnect();
      hide();
    };
  }, [panel, shown, name, horizontal, vertical, matchWidth]);
}
