import type { ReactNode } from "react";
import type { InteractiveLook, Sections } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ListboxOption } from "@sharadox/graphical-user-interface-web-library/listbox/type";

export interface SelectProperties extends InteractiveLook, Sections {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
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
  id?: string;
  className?: string;
}
