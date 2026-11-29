import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A skeleton value builds on Box: every base property but content (a shape standing for a value holds none); its
 * shape is in its color's transparent color (index's by default).
 */
export interface SkeletonValueProperties extends Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon"> {
  /** What is loading, read aloud ("Loading your name…"); without it the shape is silent (a parent says it). */
  label?: string;
  /** How wide the awaited text is, in any CSS length ("8ch" by default). */
  width?: string;
  /** A round shape this many pixels wide instead (a picture). */
  circle?: number;
}
