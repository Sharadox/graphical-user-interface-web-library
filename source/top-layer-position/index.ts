import type {
  Rectangle,
  Size,
  TopLayerCoordinates,
  TopLayerPlacement,
} from "@sharadox/graphical-user-interface-web-library/top-layer-position/type";

/**
 * Where a panel in the top layer goes beside its anchor, for browsers without CSS anchor positioning: the same
 * placement the style sheet's `position-area` gives. Down, it flips to the other side when there is no room and the
 * other side has some; across, beside it flips the same way, aligned it takes the anchor's other edge, and it is
 * always kept inside the viewport. The panel's size includes its margins (the space between the two).
 *
 * @example
 * const { top, left } = topLayerPosition(field.getBoundingClientRect(), { width: 240, height: 280 }, { width: 1280, height: 800 }, { horizontal: "aligned", vertical: "end" });
 */
export function topLayerPosition(
  anchor: Rectangle,
  panel: Size,
  viewport: Size,
  { horizontal, vertical }: TopLayerPlacement,
  rightToLeft = false,
): TopLayerCoordinates {
  const above = anchor.top - panel.height;
  const below = anchor.top + anchor.height;
  const roomAbove = above >= 0;
  const roomBelow = below + panel.height <= viewport.height;
  let top = anchor.top + (anchor.height - panel.height) / 2;
  if (vertical === "start" || vertical === "top") top = !roomAbove && roomBelow ? below : above;
  else if (vertical === "end" || vertical === "bottom") top = !roomBelow && roomAbove ? above : below;

  const right = anchor.left + anchor.width;
  const fits = (left: number) => left >= 0 && left + panel.width <= viewport.width;
  // Each side and its other one: beside on the left or the right, aligned on the left edge or the right one.
  const sides = {
    before: [anchor.left - panel.width, right],
    after: [right, anchor.left - panel.width],
    leftEdge: [anchor.left, right - panel.width],
    rightEdge: [right - panel.width, anchor.left],
  } as const;
  const side: Record<string, keyof typeof sides> = {
    start: rightToLeft ? "after" : "before",
    end: rightToLeft ? "before" : "after",
    left: "before",
    right: "after",
    aligned: rightToLeft ? "rightEdge" : "leftEdge",
  };
  let left = anchor.left + (anchor.width - panel.width) / 2;
  const chosen = side[horizontal];
  if (chosen) {
    const [first, other] = sides[chosen];
    left = !fits(first) && fits(other) ? other : first;
  }
  return { top, left: Math.max(0, Math.min(left, viewport.width - panel.width)) };
}
