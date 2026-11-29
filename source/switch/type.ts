import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * An on/off switch. It builds on Box: every base property goes to its track and wins over its defaults.
 */
export interface SwitchProperties extends Omit<BaseProperties, "children" | "defaultChecked" | "onChange"> {
  /** What it turns on, beside it. */
  label: ReactNode;
  /** Controlled: whether it is on. */
  checked?: boolean;
  /** Uncontrolled: whether it starts on. */
  defaultChecked?: boolean;
  /**
   * Called with the new value. It may answer later (a promise): the switch flips at once, is busy until then, and
   * flips back when the answer is `false`.
   */
  onChange?: (checked: boolean) => void | Promise<boolean | void>;
  disabled?: boolean;
  /** The button around the track and the words (always a `<button>` with the switch role, so the keyboard works). */
  container?: PartProperties;
  /** The thumb that glides across the track. */
  thumb?: PartProperties;
  /** The box of the words beside the track. */
  labelBox?: PartProperties;
}
