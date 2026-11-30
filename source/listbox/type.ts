import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** One option of a list: what it stores and the words it shows. */
export interface ListboxOption {
  value: string;
  label: string;
  /**
   * What the option shows in place of its label (a flag beside a country's name), in its main section; its label is
   * still what typing matches and what a field shows once it is chosen.
   */
  content?: ReactNode;
}

/**
 * The list a select or a combobox opens. It builds on Box: every base property reaches the list itself and wins over
 * its defaults; each option is a part with properties of its own (`option`).
 */
export interface ListboxProperties extends Omit<BaseProperties, "id"> {
  /** Whether it is open: it comes in with a fade, and leaves the same way before it goes. */
  open: boolean;
  /** The list's id; each option's is the list's plus `-<index>`, for `aria-activedescendant`. */
  id: string;
  /** The id of what names the list (its field's label). */
  labelledBy: string;
  options: readonly ListboxOption[];
  /** The chosen option's value, marked selected with a check. */
  chosen: string;
  /** The index of the option the keyboard is on. */
  active: number;
  onActive: (index: number) => void;
  onChoose: (index: number) => void;
  /** Shown when there is no option (nothing matches what was typed). */
  empty?: ReactNode;
  /** Every option's own properties (a box, `li` by default): the list's look first, then these. */
  option?: PartProperties;
}
