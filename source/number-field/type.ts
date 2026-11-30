import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";

/**
 * A number field. It builds on Box: every base property goes to its field box (but `prefix` and `suffix`: its
 * sections are its minus and plus buttons), and wins over its defaults.
 */
export interface NumberFieldProperties
  extends
    Omit<BaseProperties, "children" | "id" | "prefix" | "suffix" | "defaultValue" | "onChange">,
    FieldParts<number | undefined> {
  /** Controlled: the number (or `undefined` while empty). */
  value?: number;
  /** Uncontrolled: the number at first. */
  defaultValue?: number;
  /** The new number, or `undefined` once emptied. */
  onChange?: (value: number | undefined) => void;
  min?: number;
  max?: number;
  /** How much each button adds or takes away (1 by default). */
  step?: number;
  name?: string;
  disabled?: boolean;
  /** The minus button's name for assistive technology ("Fewer"). */
  decreaseLabel: string;
  /** The plus button's name ("More"). */
  increaseLabel: string;
  /** The box around the label, the field box and the messages (the field's column). */
  container?: PartProperties;
  /** The minus button: every property of a `Button`, after the field box's look. It never goes past `min`. */
  decreaseButton?: Partial<ButtonProperties>;
  /** The plus button: every property of a `Button`, after the field box's look. It never goes past `max`. */
  increaseButton?: Partial<ButtonProperties>;
}
