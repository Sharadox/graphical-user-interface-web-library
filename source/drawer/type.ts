import type { DialogProperties } from "@sharadox/graphical-user-interface-web-library/dialog/type";

/**
 * The edge a drawer slides in from: `start` and `end` follow the text's direction, `left`, `right`, `top` and `bottom`
 * are fixed sides.
 */
export type DrawerEdge = "start" | "end" | "left" | "right" | "top" | "bottom";

/** How far a drawer reaches from its edge: 320, 400 (`medium`) or 560 pixels, or the whole screen (`full`). */
export type DrawerExtent = "small" | "medium" | "large" | "full";

/**
 * A drawer: a dialog's properties (it builds on Box, so every base property reaches its panel and wins; its parts,
 * `header` and `closeButton`, take their own after the panel's look), plus where it sits and how far it reaches.
 */
export interface DrawerProperties extends DialogProperties {
  /** The edge it slides in from (`end` by default). */
  edge?: DrawerEdge;
  /** How far it reaches from its edge (`medium` by default), never more than the screen. */
  extent?: DrawerExtent;
}
