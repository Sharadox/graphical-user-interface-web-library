import type {
  HorizontalPositionName,
  InteractiveLook,
  Sections,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";

/** A tip: its button takes every look, state and section of a button; its bubble sits anywhere around it. */
export interface TipProperties extends InteractiveLook, Sections {
  /** What the tip says. */
  text: string;
  /** The button's name for screen readers. */
  label: string;
  /** Where the tip sits across the button: `center` by default; `start` and `end` beside it, `left` and `right` too. */
  horizontal?: HorizontalPositionName;
  /** Where it sits down the button: `start` (above) by default, `center` beside it, `end` (below). */
  vertical?: VerticalPositionName;
}
