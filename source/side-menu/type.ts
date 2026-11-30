import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/** One section of the page the side menu leads to. */
export interface SideMenuItem {
  /** The section's element id (`<section id="email">`). */
  id: string;
  /** What the menu calls it. */
  label: string;
  /** An icon before its words. */
  icon?: IconName;
}

/** A side menu's layout: a column beside the page, or a row that scrolls across it. */
export type SideMenuOrientation = "horizontal" | "vertical";

/** A side menu builds on Box: every base property (its main box is the `nav`), its own, and its parts' properties. */
export interface SideMenuProperties extends Omit<BaseProperties, "children"> {
  /** The navigation's name ("On This Page"). */
  label: string;
  items: readonly SideMenuItem[];
  /**
   * `vertical` (a sticky column) or `horizontal` (a sticky row that scrolls across), for every width or per
   * breakpoint: a row on phones and a column from 640 by default.
   */
  orientation?: Responsive<SideMenuOrientation>;
  /**
   * What counts as being read, as an IntersectionObserver's `rootMargin`: the top half of the screen by default
   * (`0px 0px -50% 0px`).
   */
  rootMargin?: string;
  /** Runs when the section being read changes (scrolled to, or chosen), with its id. */
  onCurrentChange?: (id: string) => void;
  /** The list of its items (a `ul`). */
  list?: PartProperties;
  /** Each item's link (transparent, from the start; active while its section is being read). */
  item?: PartProperties;
}
