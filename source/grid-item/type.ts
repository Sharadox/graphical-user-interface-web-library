import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { GridItemsAlignment } from "@sharadox/graphical-user-interface-web-library/grid/type";

/** A grid line: its number (`1` the first, `-1` the last), or a name (an area's, or a named line's). */
export type GridLine = number | (string & {});

/** How an item sits in its cell along one axis: `auto` follows the grid's items' alignment. */
export type GridSelfAlignment = "auto" | GridItemsAlignment;

/**
 * One item of a grid, placed and aligned on its own: every base property of a box, and where it sits, each for every
 * width or per breakpoint.
 */
export interface GridItemProperties extends BaseProperties {
  /** A named area of its grid: it fills it (its span and lines, when given, win on their side). */
  area?: Responsive<string>;
  /** How many columns it spans. */
  columnSpan?: Responsive<number>;
  /** The column line it starts at (`1` the first). */
  columnStart?: Responsive<GridLine>;
  /** The column line it ends at (`-1` the last: `columnStart={1} columnEnd={-1}` spans the whole row); wins over its span. */
  columnEnd?: Responsive<GridLine>;
  /** How many rows it spans. */
  rowSpan?: Responsive<number>;
  /** The row line it starts at. */
  rowStart?: Responsive<GridLine>;
  /** The row line it ends at; wins over its span. */
  rowEnd?: Responsive<GridLine>;
  /** Where it sits across its cell (`auto`, the grid's, by default). */
  justifySelf?: Responsive<GridSelfAlignment>;
  /** Where it sits down its cell (`auto`, the grid's, by default). */
  alignSelf?: Responsive<Exclude<GridSelfAlignment, "left" | "right">>;
  /** Both of its alignments at once; `justifySelf` and `alignSelf` win. */
  placeSelf?: Responsive<Exclude<GridSelfAlignment, "left" | "right">>;
}
