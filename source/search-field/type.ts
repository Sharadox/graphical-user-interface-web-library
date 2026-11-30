import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";
import type { ListboxOption, ListboxProperties } from "@sharadox/graphical-user-interface-web-library/listbox/type";

/**
 * A search field. It builds on Box: every base property goes to its field box and wins over its defaults (a `suffix`
 * given sits before its clear button); its parts take properties of their own.
 */
export interface SearchFieldProperties
  extends Omit<BaseProperties, "children" | "id" | "defaultValue" | "onChange">, FieldParts {
  /** Controlled: the words in the field. */
  value?: string;
  /** Uncontrolled: the words at first. */
  defaultValue?: string;
  /** The words, at every keystroke (and `""` once cleared). */
  onChange?: (value: string) => void;
  /** The words once the typing has paused for `debounceDelay` (at once when cleared or searched). */
  onDebouncedChange?: (value: string) => void;
  /** How long the typing must pause before `onDebouncedChange`, in milliseconds (300 by default). */
  debounceDelay?: number;
  /**
   * Enter (or the form sent): the words to search for. Without it, the form sends itself, to its `action` (given
   * through `container`).
   */
  onSearch?: (value: string) => void;
  /** The field was cleared (its clear button, or Escape). */
  onClear?: () => void;
  /** The input's name, for the form. */
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  /** The clear button's name for screen readers ("Clear Search" by default). */
  clearLabel?: string;
  /**
   * Suggestions to show under the field as it is typed into (the caller finds them: they show as given). The input
   * becomes a combobox; choosing one fills the field with its label and searches for it.
   */
  suggestions?: readonly ListboxOption[];
  /** A suggestion was chosen (before `onSearch` with its label). */
  onSuggestion?: (option: ListboxOption) => void;
  /** The search landmark around the label, the field box and the messages: a `form` with `role="search"` by default. */
  container?: PartProperties;
  /** The clear button (a square transparent `Button` with no background): the field box's look first. */
  clearButton?: Partial<ButtonProperties>;
  /** The suggestions list's own properties: the field box's look first, then these. */
  listbox?: Partial<ListboxProperties>;
  /** Every suggestion's own properties: the list's look first, then these. */
  option?: PartProperties;
}
