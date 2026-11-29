import type {
  HorizontalPositionName,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";

/** A box on the screen: where it starts, from the viewport's top left, and its size, in pixels. */
export interface Rectangle {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** A size, in pixels. */
export interface Size {
  width: number;
  height: number;
}

/** Where a panel in the top layer sits around its anchor. */
export interface TopLayerPlacement {
  /**
   * Across: `aligned` (its start edge on the anchor's, a list's), `center`, `start` and `end` beside it (following
   * the text's direction), `left` and `right` beside it too.
   */
  horizontal: HorizontalPositionName | "aligned";
  /** Down: `start` (above), `center`, `end` (below); `top` and `bottom` too. */
  vertical: VerticalPositionName;
}

/** Where a panel goes, from the viewport's top left, in pixels. */
export interface TopLayerCoordinates {
  top: number;
  left: number;
}
