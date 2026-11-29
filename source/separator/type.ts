import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A separator builds on Box: every base property but content (a line holds none), and its orientation. */
export interface SeparatorProperties extends Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon"> {
  /** Across a column (`horizontal`, by default) or between items in a row (`vertical`). */
  orientation?: "horizontal" | "vertical";
}
