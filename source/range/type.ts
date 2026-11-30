import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { TrackLook } from "@sharadox/graphical-user-interface-web-library/track/type";

/**
 * A range: two thumbs, a low and a high value, the fill between them. It builds on Box: every base property goes to
 * its track (but `prefix`, `suffix` and `icon`: the track holds only its fill; the `container` takes sections), and wins
 * over its defaults.
 */
export interface RangeProperties
  extends Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon" | "defaultValue" | "onChange">, TrackLook {
  /** Controlled: the low and the high values. */
  value?: readonly [number, number];
  /** Uncontrolled: the low and the high values at first (the minimum and the maximum by default). */
  defaultValue?: readonly [number, number];
  /** Called with the new low and high values while a thumb moves; the low never passes the high. */
  onChange?: (value: [number, number]) => void;
  /** The low thumb's accessible name. */
  lowLabel: string;
  /** The high thumb's accessible name. */
  highLabel: string;
  /** The values' name in a form: hidden inputs `<name>-low` and `<name>-high`. */
  name?: string;
}
