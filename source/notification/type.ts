import type {
  HorizontalPositionName,
  PieceLook,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ReactNode } from "react";

/**
 * A notification after an action, in the interface's color of its tone: `success`, `information` and `warn` are
 * polite, `error` is an alert.
 */
export interface Notification {
  id: number;
  message: string;
  tone: "success" | "information" | "warn" | "error";
}

export interface NotificationContextValue {
  /** Shows a notification for a few seconds (`error`s stay twice as long). */
  notify(message: string, tone?: Notification["tone"]): void;
}

/** How every notification looks (its color is its tone's) and where they sit. */
export interface NotificationProviderProperties extends Omit<PieceLook, "color"> {
  /** Where the column sits across the screen: `end` by default (the right, or the left in Arabic). */
  horizontal?: HorizontalPositionName;
  /** Where it sits down the screen: `start` (the top, under the site's bar) by default. */
  vertical?: VerticalPositionName;
  /** The region's name and the close buttons' ("Notifications", "Dismiss"). */
  label: string;
  dismissLabel: string;
  /** How long a notification stays, in milliseconds (5 seconds by default). */
  duration?: number;
  children: ReactNode;
}
