import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { BaseProperties, ScaleStep } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A grid's tracks along one axis: a count of equal tracks (`3`), `auto-fit` or `auto-fill` (as many tracks as fit,
 * each at least the minimum wide, sharing what is left: `auto-fit` stretches the cards there are, `auto-fill` keeps
 * the empty tracks), or any CSS track list (`"240px 1fr"`, `"repeat(2, 1fr) 2fr"`).
 */
export type GridTracks = number | "auto-fit" | "auto-fill" | (string & {});

/** A length: pixels as a number, or any CSS length (`"16rem"`, `"min-content"`). */
export type GridLength = number | (string & {});

/** How a grid places the items it isn't told where to put: along rows (the default), columns, filling holes or not. */
export type GridAutoFlow = "row" | "column" | "dense" | "row dense" | "column dense";

/** Where items sit inside their cells, across (`justify`) or down (`align`). Logical: `start` follows the reading direction. */
export type GridItemsAlignment = "start" | "center" | "end" | "stretch" | "baseline" | "left" | "right";

/** Where the tracks sit inside the grid when they don't fill it, or how the room between them is shared. */
export type GridContentAlignment =
  "start" | "center" | "end" | "stretch" | "space-between" | "space-around" | "space-evenly" | "left" | "right";

/**
 * A grid: every base property of a box but the flex box's own alignment and wrapping (`justify`, `align`, `wrap`),
 * which its own alignment replaces, and its tracks, areas, gaps and flow, each for every width or per breakpoint.
 */
export interface GridProperties extends Omit<BaseProperties, "justify" | "align" | "wrap"> {
  /** Its columns: a count, `auto-fit`, `auto-fill` or a track list (`none` by default: one column). */
  columns?: Responsive<GridTracks>;
  /** Its rows: a count, `auto-fit`, `auto-fill` or a track list (`none` by default: as many as the items need). */
  rows?: Responsive<GridTracks>;
  /** The narrowest a column gets with `auto-fit` or `auto-fill` (240 pixels by default; never wider than the grid). */
  columnMinimum?: Responsive<GridLength>;
  /** The shortest a row gets with `auto-fit` or `auto-fill` (240 pixels by default). */
  rowMinimum?: Responsive<GridLength>;
  /**
   * Named areas, one row after another: rows parted by commas (`"header header, side main"`), or CSS's own quoted
   * rows (`'"header header" "side main"'`); a `.` leaves a cell unnamed. Items take one with `area`.
   */
  areas?: Responsive<string>;
  /** How items without a place flow in (`row` by default). */
  autoFlow?: Responsive<GridAutoFlow>;
  /** The size of columns made beyond the template (`auto` by default). */
  autoColumns?: Responsive<GridLength>;
  /** The size of rows made beyond the template (`auto` by default). */
  autoRows?: Responsive<GridLength>;
  /** The space between rows, from the scale (`gap` by default). */
  rowGap?: Responsive<ScaleStep>;
  /** The space between columns, from the scale (`gap` by default). */
  columnGap?: Responsive<ScaleStep>;
  /** Where items sit across their cells (`stretch` by default: as wide as their column). */
  justifyItems?: Responsive<GridItemsAlignment>;
  /** Where items sit down their cells (`stretch` by default: as tall as their row). */
  alignItems?: Responsive<Exclude<GridItemsAlignment, "left" | "right">>;
  /** Both of the items' alignments at once; `justifyItems` and `alignItems` win. */
  placeItems?: Responsive<Exclude<GridItemsAlignment, "left" | "right">>;
  /** Where the columns sit across the grid (`center` by default). */
  justifyContent?: Responsive<GridContentAlignment>;
  /** Where the rows sit down the grid (`center` by default). */
  alignContent?: Responsive<Exclude<GridContentAlignment, "left" | "right">>;
  /** Both of the tracks' alignments at once; `justifyContent` and `alignContent` win. */
  placeContent?: Responsive<Exclude<GridContentAlignment, "left" | "right">>;
}
