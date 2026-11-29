import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A link of the main navigation. */
export interface NavigationLink {
  href: string;
  label: ReactNode;
  /** The page being shown: marked for assistive technology and drawn in foreground. */
  current?: boolean;
}

/**
 * The site's bar: it builds on Box, so every base property reaches the bar and wins; each part takes its own, after
 * the bar's look.
 */
export interface NavigationProperties extends BaseProperties {
  /** The name or logo, at the bar's start (a link home). */
  brand: ReactNode;
  /** The navigation's name for assistive technology ("Main"). */
  label: string;
  links: readonly NavigationLink[];
  /** What sits at the bar's end (style switches, a profile picture, a call to action); in the menu on phones. */
  actions?: ReactNode;
  /** The menu button's names, closed and open ("Open the menu", "Close the menu"). */
  menuLabel: string;
  closeLabel: string;
  /** The width below which the links and actions move into the menu: 640, 960 (the default) or 1280. */
  collapse?: 640 | 960 | 1280;
  /** The wrapper inside the bar, holding its content at the page's width. */
  wrapper?: PartProperties;
  /** The box holding the brand. */
  brandBox?: PartProperties;
  /** The bar's list of links (a `nav`). */
  list?: PartProperties;
  /** The box holding the actions in the bar. */
  actionsBox?: PartProperties;
  /** The phone menu's button (square and transparent, in foreground, by default). */
  menuButton?: PartProperties;
  /** The phone menu (a `nav` under the bar). */
  menu?: PartProperties;
  /** The phone menu's list of links. */
  menuList?: PartProperties;
  /** The box holding the actions in the phone menu. */
  menuActionsBox?: PartProperties;
  /** Every link, in the bar and in the phone menu (a transparent button-looking link by default). */
  link?: PartProperties;
}
