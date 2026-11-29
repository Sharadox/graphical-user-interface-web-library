import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { CheckboxProperties } from "@sharadox/graphical-user-interface-web-library/checkbox/type";

/**
 * A group of checkboxes that become radios: one choice among them. It builds on Box: every base property goes to
 * the group's box and wins over its defaults.
 */
export interface RadioGroupProperties extends Omit<BaseProperties, "children" | "defaultValue" | "onChange"> {
  /** The group's name, shown above it. */
  label: ReactNode;
  /** Its `Checkbox`es, each with a `value`. */
  children: ReactNode;
  /** The form field's name; one is made otherwise. */
  name?: string;
  /** Controlled: the chosen value, or `null` for none (`undefined` leaves the group uncontrolled). */
  value?: string | null;
  /** Uncontrolled: the value chosen at first (none by default). */
  defaultValue?: string;
  /** Told the value chosen, or `null` when the chosen radio was pressed again and unchecked. */
  onChange?: (value: string | null) => void;
  disabled?: boolean;
  /** What is wrong, under the options; marks the group invalid. */
  error?: ReactNode;
  /** The label's box (it names the group). */
  labelBox?: PartProperties;
  /** The error's box (a `<p>` in the error color by default). */
  errorBox?: PartProperties;
  /** Every checkbox's properties (its look, a state…), after the group's look; each checkbox's own win. */
  checkbox?: Partial<CheckboxProperties>;
}
