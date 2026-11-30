import type { ComponentType, ReactNode } from "react";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonLinkProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { MenuProperties } from "@sharadox/graphical-user-interface-web-library/menu/type";

/** One page on the way: its name, where it is, and an icon before its name. */
export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
  icon?: IconName;
}

/**
 * A breadcrumb builds on Box: every base property reaches its `nav` and wins over its defaults; its parts take their
 * own, after its look.
 */
export interface BreadcrumbProperties extends BaseProperties {
  /** The navigation's name for screen readers ("Breadcrumb"). */
  label: string;
  /** The pages from the top down to the current one (the last). */
  items: readonly BreadcrumbItem[];
  /** The most items shown (4 by default): beyond it, the middle ones collapse into a menu. */
  maxItems?: number;
  /** The name of the button opening the collapsed items' menu ("Show Every Page"). */
  moreLabel: string;
  /** The link component (next/link's `Link` by default). */
  link?: ComponentType<ButtonLinkProperties>;
  /** A row (the default) or a column. */
  orientation?: "horizontal" | "vertical";
  /** The ordered list (an `ol`, gap 4, wrapping). */
  list?: PartProperties;
  /** Every item (an `li`, gap 4). */
  item?: PartProperties;
  /** Every separator (a chevron, hidden from screen readers). */
  separator?: PartProperties;
  /** Every page's link or text (inline). */
  crumb?: PartProperties;
  /** The current page's, over `crumb` (active, `aria-current="page"`). */
  current?: PartProperties;
  /** The collapsed items' menu: its button's look (inline, square, `…`) and its own parts. */
  moreButton?: Partial<MenuProperties>;
}
