import type {
  BaseProperties,
  HorizontalPositionName,
  PartProperties,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ReactNode } from "react";

/**
 * A notification after an action, in the interface's color of its tone (index for `plain`, which has no icon):
 * `success`, `information`, `warn` and `plain` are polite, `error` is an alert.
 */
export interface Notification {
  id: number;
  message: string;
  tone: "success" | "information" | "warn" | "error" | "plain";
}

export interface NotificationContextValue {
  /** Shows a notification for a few seconds (`error`s stay twice as long); `plain` (index, no icon) by default. */
  notify(message: string, tone?: Notification["tone"]): void;
}

/**
 * Where the notifications sit, and how each looks: it builds on Box, so every base property reaches each notification
 * (its tone's color by default) and wins; its parts (`region`, `closeButton`) take their own.
 */
export interface NotificationProviderProperties extends BaseProperties {
  /** Where the column sits across the screen: `end` by default (the right, or the left in Arabic). */
  horizontal?: HorizontalPositionName;
  /** Where it sits down the screen: `start` (the top, under the site's bar) by default. */
  vertical?: VerticalPositionName;
  /** The region's name and the close buttons' ("Notifications", "Dismiss"). */
  label: string;
  dismissLabel: string;
  /** How long a notification stays, in milliseconds (5 seconds by default). */
  duration?: number;
  /** The page under the notifications. */
  children: ReactNode;
  /** The region's box: the column of notifications, over the page. */
  region?: PartProperties;
  /** Each notification's close button (a square, outlined index button by default). */
  closeButton?: PartProperties;
}
