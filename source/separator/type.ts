import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A separator builds on Box: every base property but content and an indicator (a line, a void element, holds none), and
 * its orientation.
 */
export interface SeparatorProperties extends Omit<
  BaseProperties,
  "children" | "prefix" | "suffix" | "icon" | "indicator"
> {
  /** Across a column (`horizontal`, by default) or between items in a row (`vertical`). */
  orientation?: "horizontal" | "vertical";
}
