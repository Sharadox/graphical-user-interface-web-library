import type { ReactNode } from "react";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { IndicatorProperties } from "@sharadox/graphical-user-interface-web-library/indicator/type";

/** One of the latest notifications, as the bell keeps it (data only: where it comes from is the site's). */
export interface BellNotification {
  /** Tells it apart (React's key, and what `onRead` gets). */
  id: string;
  /** What it says. */
  message: ReactNode;
  /** Any color of the interface; the role colors show their icon. None is index. */
  color?: string;
  /** When it came: a date, or milliseconds since the epoch. */
  time: Date | number;
  /** Already seen: it no longer counts in the indicator. */
  read?: boolean;
}

/**
 * A notification bell builds on its button (and so on Box): every button property but its content and icon, its own,
 * and its parts' properties.
 */
export interface NotificationBellProperties extends Omit<
  ButtonProperties,
  "children" | "icon" | "href" | "link" | "indicator"
> {
  /** The button's and the panel's name ("Notifications"). */
  label: string;
  /** The latest notifications, newest first. */
  notifications: readonly BellNotification[];
  /** What the panel says without any ("Nothing new."). */
  emptyLabel: string;
  /** How many are unread, in words, for screen readers ("3 unread"); it follows the button's name. */
  unreadLabel: (count: number) => string;
  /** Marks one as read: given, each unread one has a button for it (named by `readLabel`). */
  onRead?: (id: string) => void;
  readLabel?: string;
  /** Marks every one as read: given, the panel has a button for it while any is unread. */
  onReadAll?: () => void;
  readAllLabel?: string;
  /** Clears them all: given, the panel has a button for it while there are any. */
  onClear?: () => void;
  clearLabel?: string;
  /** The locale the times are written in (`en` by default: "5 minutes ago"). */
  locale?: string;
  /** The panel (a dialog beside the button, in its look, active). */
  panel?: PartProperties;
  /** The panel's header: its title and its buttons (`space-between`, wrapping). */
  header?: PartProperties;
  /**
   * The unread count's indicator, shown while any is unread: every setting of an `Indicator` (its place, its maximum,
   * any look; small, filled, brand, active at the end of the end by default) but the count, which is the bell's, and a
   * label (the bell's name says the count).
   */
  indicator?: Omit<IndicatorProperties, "count" | "label">;
  /** The list of notifications (a `ul`). */
  list?: PartProperties;
  /** Each notification (an `li`, transparent, in its own color). */
  item?: PartProperties;
  /** Each unread notification's mark-as-read button (square, transparent). */
  readButton?: PartProperties;
  /** The mark-all-as-read button (transparent). */
  readAllButton?: PartProperties;
  /** The clear button (transparent). */
  clearButton?: PartProperties;
}
