import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { TrackLook } from "@sharadox/graphical-user-interface-web-library/track/type";

/**
 * A progress bar, or with `adjustable` a slider. It builds on Box: every base property goes to its track (but `prefix`,
 * `suffix` and `icon`: the track holds only its fill; the `container` takes sections), and wins over its defaults.
 */
export interface ProgressProperties
  extends Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon" | "defaultValue" | "onChange">, TrackLook {
  /** Controlled: the value. */
  value?: number;
  /** Uncontrolled: the value at first (the minimum by default). */
  defaultValue?: number;
  /** Called with the new value while the thumb moves. */
  onChange?: (value: number) => void;
  /** A thumb that drags the fill to either side: a slider (role `slider`), moved by the pointer and the keyboard. */
  adjustable?: boolean;
  /** No value known yet: the fill sweeps along the track. Not with `adjustable`. */
  indeterminate?: boolean;
  /** The value's name in a form (a hidden input). */
  name?: string;
}
