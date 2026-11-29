import type { ReactNode } from "react";
import type { InteractiveLook } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A group of checkboxes that become radios: one choice among them. Its looks go to each, unless one sets its own. */
export interface RadioGroupProperties extends InteractiveLook {
  /** The group's name, shown above it. */
  label: ReactNode;
  /** Its `Checkbox`es, each with a `value`. */
  children: ReactNode;
  /** The form field's name; one is made otherwise. */
  name?: string;
  /** Controlled: the chosen value. */
  value?: string;
  /** Uncontrolled: the value chosen at first. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** What is wrong, under the options; marks the group invalid. */
  error?: ReactNode;
  className?: string;
}
