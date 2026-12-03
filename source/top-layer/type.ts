import type { TopLayerPlacement } from "@sharadox/sharadox-design-web-library/top-layer-position/type";

/** How a panel in the top layer sits by its anchor. */
export interface TopLayerOptions {
  /**
   * Where it sits, for browsers without CSS anchor positioning (the style sheet's `position-area` says it for the
   * others): below, its start edge on the anchor's, by default.
   */
  placement?: TopLayerPlacement;
  /** Exactly as wide as its anchor (a list under its field), for browsers without CSS anchor positioning. */
  matchWidth?: boolean;
}
