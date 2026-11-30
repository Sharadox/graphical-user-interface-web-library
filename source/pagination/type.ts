import type { ComponentType, ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonLinkProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

/** What the range shows: a page's number, or an ellipsis for the pages between. */
export type PaginationItem = number | "ellipsis";

/** How many pages the range keeps around the current one and at each end. */
export interface PaginationRangeOptions {
  /** Pages on each side of the current one (1 by default). */
  siblings?: number;
  /** Pages kept at each end (1 by default). */
  boundaries?: number;
}

/** Everything a pagination takes but its first and last buttons. */
interface PaginationBaseProperties extends Omit<BaseProperties, "onChange">, PaginationRangeOptions {
  /** The navigation's name for screen readers ("Pages"). */
  label: string;
  /** How many pages there are. */
  count: number;
  /** Controlled: the current page (1 the first). */
  page?: number;
  /** Uncontrolled: the page shown at first (1 by default). */
  defaultPage?: number;
  /** Told the page asked for (a page, previous, next, first or last pressed). */
  onChange?: (page: number) => void;
  /** Link mode: every page is a link to the address this gives it; otherwise every page is a button. */
  href?: (page: number) => string;
  /** The link component in link mode (next/link's `Link` by default). */
  link?: ComponentType<ButtonLinkProperties>;
  /** The previous page button's name. */
  previousLabel: string;
  /** The next page button's name. */
  nextLabel: string;
  /** A page button's name for screen readers ("Page 3"); its number otherwise. */
  pageLabel?: (page: number) => string;
  /**
   * Compact: only previous, where it is (`status`) and next. On phones, below 640 pixels (`phone`, the default),
   * `always` or `never`.
   */
  compact?: "phone" | "always" | "never";
  /** Where it is, in compact mode (`3 / 10` by default). */
  status?: (page: number, count: number) => ReactNode;
  /** A row (the default) or a column. */
  orientation?: "horizontal" | "vertical";
  /** The list of buttons (a `ul`, gap 4). */
  list?: PartProperties;
  /** Every page button (the current one active, `aria-current="page"`). */
  pageButton?: PartProperties;
  /** The previous page button (square, a chevron). */
  previousButton?: PartProperties;
  /** The next page button. */
  nextButton?: PartProperties;
  /** The first page button. */
  firstButton?: PartProperties;
  /** The last page button. */
  lastButton?: PartProperties;
  /** Every ellipsis. */
  ellipsisBox?: PartProperties;
  /** The compact status. */
  statusBox?: PartProperties;
}

/** First and last buttons, shown (the default): each needs its name. */
interface WithFirstAndLast {
  /** Buttons to the first and the last page (a chevron to a line): shown by default, `false` takes them away. */
  firstAndLast?: true;
  /** The first page button's name. */
  firstLabel: string;
  /** The last page button's name. */
  lastLabel: string;
}

/** Without first and last buttons: no names needed. */
interface WithoutFirstAndLast {
  firstAndLast: false;
  firstLabel?: string;
  lastLabel?: string;
}

/**
 * A pagination builds on Box: every base property reaches its `nav` and wins over its defaults; its parts take their
 * own, after its look. Its first and last buttons show by default, named by `firstLabel` and `lastLabel`;
 * `firstAndLast={false}` takes them (and the need for their names) away.
 */
export type PaginationProperties = PaginationBaseProperties & (WithFirstAndLast | WithoutFirstAndLast);
