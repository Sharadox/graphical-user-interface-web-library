import type { ComponentType, ReactNode } from "react";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type {
  BaseProperties,
  HorizontalPositionName,
  PartProperties,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonLinkProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

/**
 * One item of a menu: an action (`onSelect`), a link (`href`), a checkable item (`checked`), or a submenu (`items`).
 */
export interface MenuItem {
  type?: "item";
  label: ReactNode;
  /** An icon before its label. */
  icon?: IconName;
  /** What pressing it does; the menu then closes and the focus goes back to its button. */
  onSelect?: () => void;
  /** Where it leads: a link. */
  href?: string;
  /** Reached by the keyboard, but it does nothing. */
  disabled?: boolean;
  /** An action that destroys something: in the error color. */
  destructive?: boolean;
  /** A checkable item (`menuitemcheckbox`): whether it is checked. Pressing it keeps the menu open. */
  checked?: boolean;
  /** Told a checkable item's new state. */
  onCheckedChange?: (checked: boolean) => void;
  /** A submenu, opening beside the item. */
  items?: readonly MenuEntry[];
}

/** A line between items. */
export interface MenuSeparator {
  type: "separator";
}

/** Items under a label of their own (`role="group"`). */
export interface MenuGroup {
  type: "group";
  label: ReactNode;
  items: readonly MenuEntry[];
}

export type MenuEntry = MenuItem | MenuSeparator | MenuGroup;

/**
 * A menu builds on Box: every base property reaches its button (its trigger) and wins; its parts take their own,
 * after the button's look.
 */
export interface MenuProperties extends BaseProperties {
  /** What the menu holds, in order. */
  items: readonly MenuEntry[];
  /** Where the menu sits across its button: `aligned` (its start edge on the button's, the default), `start` and `end` beside it, `center`, `left`, `right`. */
  horizontal?: HorizontalPositionName | "aligned";
  /** Where it sits down its button: `end` (below, the default), `start` (above), `center`. */
  vertical?: VerticalPositionName;
  /** Told when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Its button can't be pressed. */
  disabled?: boolean;
  /** The link component for items with `href` (next/link's `Link` by default). */
  link?: ComponentType<ButtonLinkProperties>;
  /** The menu's box (and every submenu's): the button's variant, active, padding 4, gap 4. */
  panel?: PartProperties;
  /** Every item (a transparent button or link; a checked one active). */
  item?: PartProperties;
  /** Every group's label. */
  groupLabel?: PartProperties;
  /** Every separator. */
  separator?: PartProperties;
}
