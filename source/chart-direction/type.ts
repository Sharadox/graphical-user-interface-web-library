import type { BoxDirection } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * The way a chart's categories run, in Box's words: across (`left-to-right`, `right-to-left`; the values upward) or
 * down or up (`top-to-bottom`, `bottom-to-top`; the values from where the text starts).
 */
export type ChartDirection = BoxDirection;

/**
 * A chart's direction resolved: the way its model lays it out, and whether the drawing follows the reading direction
 * (mirrored where the text runs right to left, by its style sheet, so it draws right on the server already).
 */
export interface ChartFlow {
  direction: ChartDirection;
  follows: boolean;
}
