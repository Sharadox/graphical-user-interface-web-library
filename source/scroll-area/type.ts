import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** Which way it scrolls: down (`vertical`, the default), across (`horizontal`) or `both`. */
export type ScrollOrientation = "vertical" | "horizontal" | "both";

/**
 * A box that scrolls on its own: every base property of a box (its layout goes to its content, the rest to its
 * frame), what names it, and how it scrolls. Its `content` is its part, not the HTML attribute.
 */
export interface ScrollAreaProperties extends Omit<BaseProperties, "content"> {
  /** What it holds, for assistive technology ("Messages"): its name once it scrolls and takes the keyboard's focus. */
  label: string;
  /** Which way it scrolls (`vertical` by default). */
  orientation?: ScrollOrientation;
  /** Fades the sides it can still scroll toward, showing there is more (on by default). */
  fade?: boolean;
  /** Snaps to its content's children as it scrolls: always (`mandatory`) or when near one (`proximity`). */
  snap?: "mandatory" | "proximity";
  /** Where each child snaps (`start` by default). */
  snapAlign?: "start" | "center" | "end";
  /** Its content (the box inside it that holds its children and takes its layout): every base property. */
  content?: PartProperties;
}
