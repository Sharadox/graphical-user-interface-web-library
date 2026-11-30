import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { CheckboxProperties } from "@sharadox/graphical-user-interface-web-library/checkbox/type";

/** Which way a column is sorted. */
export type SortDirection = "ascending" | "descending";

/** How the rows are sorted: by which column, which way. */
export interface TableSort {
  column: string;
  direction: SortDirection;
}

/** One column: its header, how each row's cell shows, and how it sorts. */
export interface TableColumn<Row> {
  /** Its name among the columns, and the row's field it shows by default. */
  key: string;
  header: ReactNode;
  /** A row's cell (the row's `key` field by default). */
  cell?: (row: Row, index: number) => ReactNode;
  /** The value it sorts by (the row's `key` field by default). */
  value?: (row: Row) => unknown;
  /** Its header is a button that sorts by it. */
  sortable?: boolean;
  /** How two rows compare, ascending (by `value` otherwise: numbers, dates, or words with their numbers in order). */
  compare?: (first: Row, second: Row) => number;
  /** Where its cells' text sits (`start` by default). */
  align?: "start" | "center" | "end";
  /** Its cells name their rows (`th scope="row"`). */
  rowHeader?: boolean;
  /** Its cell in the footer. */
  footer?: ReactNode;
}

/**
 * A table builds on Box: every base property reaches its box (around the table, scrolling across on narrow screens)
 * and wins over its defaults; the table, its header, rows and cells are parts taking every base property too.
 */
export interface TableProperties<Row> extends BaseProperties {
  /** What the table holds: its caption, which names it. */
  caption: ReactNode;
  /** The caption only names the table for screen readers. */
  hideCaption?: boolean;
  columns: readonly TableColumn<Row>[];
  /** The rows' data; without it, `children` are its rows (`tr`s of its own). */
  rows?: readonly Row[];
  /** A row's key, for selection (its `id`, or its index, by default). */
  rowKey?: (row: Row, index: number) => string;
  /** Controlled: how the rows are sorted (`null`: as given). */
  sort?: TableSort | null;
  /** Uncontrolled: how they are sorted at first. */
  defaultSort?: TableSort | null;
  /** Told the sorting asked for: ascending, then descending, then none (`null`). */
  onSortChange?: (sort: TableSort | null) => void;
  /** A checkbox in front of every row, and one for them all in the header. */
  selectable?: boolean;
  /** Controlled: the selected rows' keys. */
  selected?: readonly string[];
  /** Uncontrolled: the rows selected at first. */
  defaultSelected?: readonly string[];
  /** Told the selected rows' keys. */
  onSelectionChange?: (selected: string[]) => void;
  /** The select-all checkbox's name ("Select All"). */
  selectAllLabel?: string;
  /** A row's checkbox's name ("Select Ana"). */
  selectRowLabel?: (row: Row) => string;
  /** The header row stays in view while the table's box scrolls (on by default; give the box a height to scroll). */
  stickyHeader?: boolean;
  /** Every other row tinted. */
  zebra?: boolean;
  /** What shows, across every column, when there are no rows (an `EmptyState`, say). */
  empty?: ReactNode;
  /** Rows of skeletons while the data loads; the table is busy. */
  loading?: boolean;
  /** How many skeleton rows (3 by default). */
  loadingRows?: number;
  /** What is loading, read aloud once ("Loading people…"). */
  loadingLabel?: string;
  /** The `table` itself. */
  table?: PartProperties;
  /** The `caption`. */
  captionBox?: PartProperties;
  /** The `thead`. */
  head?: PartProperties;
  /** The header's `tr`. */
  headerRow?: PartProperties;
  /** Every column header (`th scope="col"`). */
  headerCell?: PartProperties;
  /** A sortable column's header button (transparent, filling its cell). */
  sortButton?: PartProperties;
  /** The `tbody`. */
  body?: PartProperties;
  /** Every row (a selected one active). */
  row?: PartProperties;
  /** Every cell of the body (`td`, or `th scope="row"`). */
  cell?: PartProperties;
  /** The `tfoot`. */
  foot?: PartProperties;
  /** The footer's `tr`. */
  footerRow?: PartProperties;
  /** Every cell of the footer. */
  footerCell?: PartProperties;
  /** The cell holding `empty`. */
  emptyCell?: PartProperties;
  /** Every checkbox (select all and each row's). */
  checkbox?: Partial<CheckboxProperties>;
}
