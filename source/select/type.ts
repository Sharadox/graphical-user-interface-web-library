import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";
import type { ListboxOption, ListboxProperties } from "@sharadox/graphical-user-interface-web-library/listbox/type";

/**
 * A select. It builds on Box: every base property reaches its field box and wins over its defaults; its parts, the
 * list (`listbox`) and each option (`option`), take properties of their own.
 */
export interface SelectProperties extends Omit<BaseProperties, "id" | "defaultValue" | "onChange"> {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** What the chosen value must be, each broken rule an item of the error list (see `Field`). */
  rules?: FieldParts["rules"];
  options: readonly ListboxOption[];
  /** Controlled: the chosen value. */
  value?: string;
  /** Uncontrolled: the value chosen at first. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** With a name, the value goes in a hidden field for forms. */
  name?: string;
  /** Shown while nothing is chosen. */
  placeholder?: ReactNode;
  disabled?: boolean;
  /** The control's id (the label names it); one is made otherwise. */
  id?: string;
  /** The options list's own properties: the field box's look first, then these. */
  listbox?: Partial<ListboxProperties>;
  /** Every option's own properties: the list's look first, then these (over the list's own `option`). */
  option?: PartProperties;
}
