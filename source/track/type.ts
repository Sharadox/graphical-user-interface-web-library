import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { TrackOrientation } from "@sharadox/graphical-user-interface-web-library/track-value/type";
import type { ValueFormat } from "@sharadox/graphical-user-interface-web-library/value-format/type";

/**
 * Where a track's value shows: `start` or `end` beside it along the line (following the reading direction), `above`
 * or `below` it, or `inside` it (in the track's color over the track, in the fill's text over the fill).
 */
export type TrackValuePosition = "start" | "end" | "above" | "below" | "inside";

/** What a progress bar and a range share: their range, orientation, value and parts. */
export interface TrackLook extends ValueFormat {
  /**
   * The bar's label, shown above it like a field's (the value at the end of its row): it names the bar (a progress
   * bar's, a slider's, a range's group).
   */
  label: ReactNode;
  /** Hides the label's row from sight; screen readers still read the label. */
  hideLabel?: boolean;
  /** The lowest value (0 by default). */
  minimum?: number;
  /** The highest value (100 by default). */
  maximum?: number;
  /** The step a thumb moves by, from the minimum (1 by default). */
  step?: number;
  /** `horizontal` (the default: filling along the line, from the right in right-to-left text) or `vertical` (upward). */
  orientation?: TrackOrientation;
  /**
   * Shows the value beside or inside the bar (`valuePosition`) instead of in the label's row: the value shows once. A
   * percent of the range by default, or a currency, a unit or a format of your own.
   */
  showValue?: boolean;
  /** Where the value shows: `end` by default on a horizontal bar, `below` on a vertical one. */
  valuePosition?: TrackValuePosition;
  /** A thumb refuses the pointer and the keyboard, and the whole is faded. */
  disabled?: boolean;
  /** The column around everything: the label's row, then the bar. */
  column?: PartProperties;
  /** The label's row: the label at the start, the value at the end. */
  header?: PartProperties;
  /** The label in its row (a `span`, the size's text and weight): the bar's look first, like a field's label. */
  labelBox?: PartProperties;
  /** The value at the end of the label's row (shown unless indeterminate, or `showValue` puts it by the bar). */
  headerValueBox?: PartProperties;
  /** The box around the bar and its value (and its hidden inputs). */
  container?: PartProperties;
  /** The fill (adjustable, the chosen area): filled in the bar's color by default. */
  fill?: PartProperties;
  /**
   * Each knob (adjustable): the switch's, an end of the fill, which draws it; it paints only a variant given here
   * (active while dragged).
   */
  thumb?: PartProperties;
  /** The value's box beside the bar (or the value's words inside it). */
  valueBox?: PartProperties;
}

/**
 * A track: one value (a progress bar, a slider) or two (a range). It builds on Box: every base property goes to the
 * track (but `prefix`, `suffix` and `icon`: it holds only its fill; give sections to the `container`).
 */
export interface TrackProperties
  extends Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon" | "defaultValue" | "onChange">, TrackLook {
  /** Controlled: the values, low to high. */
  value?: readonly number[];
  /** Uncontrolled: the values at first. */
  defaultValue: readonly number[];
  /** Called with the new values while a thumb moves. */
  onChange?: (values: number[]) => void;
  /** Thumbs move the values (a slider, a range); without, a progress bar. */
  adjustable?: boolean;
  /** No value known yet: the fill sweeps along the track (still under reduced motion). Not with thumbs. */
  indeterminate?: boolean;
  /** Each thumb's accessible name (the label by default). */
  thumbLabels?: readonly (string | undefined)[];
  /** Each value's name in a form: a hidden input per value that has one. */
  names?: readonly (string | undefined)[];
  /** The fill starts at the first value (a range) rather than the minimum. */
  between?: boolean;
  /** The container's role (a range's `group`, named by the label). */
  containerRole?: string;
}
