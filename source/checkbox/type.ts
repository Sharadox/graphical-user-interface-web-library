import type { ToggleMarkProperties } from "@sharadox/graphical-user-interface-web-library/toggle-mark/type";

export interface CheckboxProperties extends Omit<ToggleMarkProperties, "type" | "checked" | "onChange"> {
  /** Controlled: whether it is checked (alone; in a radio group, the group says). */
  checked?: boolean;
  /** Uncontrolled: whether it starts checked (alone). */
  defaultChecked?: boolean;
  /** Alone: told whether it is now checked. In a radio group, the group is told instead. */
  onChange?: (checked: boolean) => void;
  /** Its value: what a radio group chooses when it is checked, or what a form sends. */
  value?: string;
}
