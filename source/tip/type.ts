import type {
  BaseProperties,
  HorizontalPositionName,
  PartProperties,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A tip: it builds on Box, so every base property reaches its trigger (a button) and wins; its `bubble` takes its
 * own, after the trigger's look, and sits anywhere around it.
 */
export interface TipProperties extends BaseProperties {
  /** What the tip says. */
  text: string;
  /** The button's name for screen readers. */
  label: string;
  /** Where the tip sits across the button: `center` by default; `start` and `end` beside it, `left` and `right` too. */
  horizontal?: HorizontalPositionName;
  /** Where it sits down the button: `start` (above) by default, `center` beside it, `end` (below). */
  vertical?: VerticalPositionName;
  /**
   * The bubble's box (its button's variant, outlined for an inline or no-background button, active, in index, medium,
   * by default).
   */
  bubble?: PartProperties;
}
