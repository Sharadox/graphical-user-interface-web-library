import type { ChartLayout } from "@sharadox/graphical-user-interface-web-library/chart-layout/type";

/** A point of the drawing, in pixels from its top left. */
export interface ChartPoint {
  x: number;
  y: number;
}

/** A box, in pixels from the drawing's top left (a bar; its corners are the corner style's, drawn by the renderer). */
export interface ChartRectangle {
  kind: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A disc around a center (a point). */
export interface ChartCircle {
  kind: "circle";
  x: number;
  y: number;
  radius: number;
}

/**
 * A ring's slice around a center (a pie's slice): from an angle to another in radians, 0 at the top and growing
 * clockwise (`to` below `from` runs counterclockwise), between two radii (an inner one of 0 reaches the center).
 */
export interface ChartSector {
  kind: "sector";
  x: number;
  y: number;
  inner: number;
  outer: number;
  from: number;
  to: number;
}

/**
 * The area between a line and the baseline: the line's points, and the baseline's coordinate across the axis the
 * categories run along (`along`: `x` when they run across, its baseline a `y`; `y` when they run down or up).
 */
export interface ChartArea {
  kind: "area";
  points: readonly ChartPoint[];
  baseline: number;
  along: "x" | "y";
}

/** A line through points, in order. */
export interface ChartPolyline {
  kind: "line";
  points: readonly ChartPoint[];
}

/** Any shape a chart's mark has. */
export type ChartShape = ChartRectangle | ChartCircle | ChartSector | ChartArea | ChartPolyline;

/** What a mark is: each draws and reacts its own way. */
export type ChartMarkRole = "bar" | "point" | "line" | "area" | "slice";

/** Where a bar grows from as it comes in: from the baseline, the way its value points. */
export type ChartGrowth = "up" | "down" | "left" | "right";

/**
 * One mark of a chart, in the order it is drawn: its role, its shape, its color, its series (`group`) and, for one
 * the pointer and the keyboard reach, its item (its place in the keyboard's order).
 */
export interface ChartMark {
  role: ChartMarkRole;
  shape: ChartShape;
  /** Any color of the interface. */
  color: string;
  group: number;
  item?: number;
  grow?: ChartGrowth;
  /** Shown only while hovered or reached (a line chart's points without `points`). */
  quiet?: boolean;
}

/** An item the pointer and the keyboard reach: where its tip shows, its series, and what the pointer finds it by. */
export interface ChartItem {
  anchor: ChartPoint;
  group: number;
  /** A box or a slice holds the pointer inside it; a circle is the nearest one to the pointer. */
  target: ChartRectangle | ChartSector | ChartCircle;
}

/** What a chart's model draws its marks as a whole: bars, lines, or a pie. */
export type ChartModelKind = "bar" | "line" | "pie";

/**
 * A chart laid out, independent of any drawing: its axes' layout (none on a pie), its marks in drawing order, and its
 * items in the keyboard's order.
 */
export interface ChartModel {
  kind: ChartModelKind;
  layout?: ChartLayout;
  marks: readonly ChartMark[];
  items: readonly ChartItem[];
}

/** The drawing's size and its text's, in pixels. */
export interface ChartSize {
  width: number;
  height: number;
  fontSize: number;
}

/** A box around a shape, in pixels. */
export interface ChartBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
