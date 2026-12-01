/**
 * A mark's status: `hover` while the pointer or the keyboard is on it, `self` while it (its series, or its legend
 * entry) is focused otherwise, `other` while another is, `rest` while nothing is.
 */
export type ChartMarkStatus = "rest" | "self" | "other" | "hover";

/** What the pointer and the keyboard are on: an item (and its series), and a legend entry hovered. */
export interface ChartInteraction {
  active?: number;
  /** The active item's series. */
  activeGroup?: number;
  /** The legend entry hovered: its series. */
  entry?: number;
}
