import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A skeleton builds on Box: every base property (its shapes in its color's transparent color, index's by default),
 * its own, and its card's.
 */
export interface SkeletonProperties extends Omit<BaseProperties, "children"> {
  /** What is loading, read aloud once ("Loading devices…"). */
  label: string;
  /**
   * What it stands for: `lines` of text (the default), a `card` of lines, a `list` of rows (an icon, two lines and a
   * button each), a `profile` (a picture and a name), a grid of `cards`, or one `block` filling the skeleton (as big
   * as it is made, in its corners: a picture).
   */
  shape?: "lines" | "card" | "list" | "profile" | "cards" | "block";
  /** How many lines of text (3 by default). */
  lines?: number;
  /** How many rows or cards (3 by default). */
  rows?: number;
  /** A block (a picture, a card) instead of lines, this many pixels tall. */
  height?: number;
  /** Each card it draws (an outlined column, `padding` 24, `gap` 12). */
  card?: PartProperties;
}
