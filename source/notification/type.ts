import type {
  BaseProperties,
  HorizontalPositionName,
  PartProperties,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ReactNode } from "react";

/**
 * A notification after an action, in any of the interface's colors (`red`, `brand`, `rainbow`, a brand's own…), or
 * index when it has none. The role colors keep their icon (`success` a check, `information` a bell, `warn` and
 * `error` a warning); any other color, and none, shows no icon. All are polite, but `error`, an alert.
 */
export interface Notification {
  id: number;
  message: string;
  /** The interface color's name; none is index. */
  color?: string;
}

export interface NotificationContextValue {
  /**
   * Shows a notification for a few seconds (`error`s stay twice as long), in any of the interface's colors: index,
   * with no icon, when none is given.
   *
   * @example
   * notify("Saved.", "success");
   * notify("Moved to the archive.", "brand");
   */
  notify(message: string, color?: string): void;
}

/**
 * Where the notifications sit, and how each looks: it builds on Box, so every base property reaches each notification
 * (its own color by default) and wins; its parts (`region`, `closeButton`) take their own.
 */
export interface NotificationProviderProperties extends BaseProperties {
  /**
   * Where they sit across the screen: `end` by default (the right, or the left in Arabic). Every provider's
   * notifications at the same position share one stack, one after another.
   */
  horizontal?: HorizontalPositionName;
  /** Where they sit down the screen: `start` (the top, under the site's bar) by default. */
  vertical?: VerticalPositionName;
  /** The region's name and the close buttons' ("Notifications", "Dismiss"). */
  label: string;
  dismissLabel: string;
  /** How long a notification stays, in milliseconds (5 seconds by default). */
  duration?: number;
  /** The page under the notifications. */
  children: ReactNode;
  /** The region: this provider's notifications' section in its position's stack over the page; it draws no box of its own (`display: contents`), so they line up among every provider's there. */
  region?: PartProperties;
  /** Each notification's close button (a square, transparent index button in its notification's color by default). */
  closeButton?: PartProperties;
}
