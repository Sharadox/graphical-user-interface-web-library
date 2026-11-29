import type { ReactNode } from "react";
import type { SelectProperties } from "@sharadox/graphical-user-interface-web-library/select/type";

/**
 * A combobox. It builds on Box, as a select does: every base property reaches its field box and wins over its
 * defaults; its parts, the list (`listbox`) and each option (`option`), take properties of their own.
 */
export interface ComboboxProperties extends Omit<SelectProperties, "placeholder"> {
  /** Shown in the empty input. */
  placeholder?: string;
  /** Shown in the list when nothing matches what was typed. */
  empty?: ReactNode;
}
