import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";
import type { ListboxProperties } from "@sharadox/graphical-user-interface-web-library/listbox/type";

/** Why a tag wasn't added: the same as one it has, refused by `validate`, or one more than `maxTags`. */
export type TagRejection = "duplicate" | "invalid" | "maximum";

/**
 * A tag input. It builds on Box: every base property goes to its field box and wins over its defaults; its parts
 * (each tag, each remove button, the suggestions list and its options) take properties of their own.
 */
export interface TagInputProperties
  extends Omit<BaseProperties, "children" | "id" | "defaultValue" | "onChange">, FieldParts<readonly string[]> {
  /** Controlled: the tags. */
  value?: readonly string[];
  /** Uncontrolled: the tags at first. */
  defaultValue?: readonly string[];
  /** The tags, once one is added or removed. */
  onChange?: (tags: string[]) => void;
  /** With a name, each tag goes in a hidden field of that name for forms. */
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  /** The most tags it takes; one more is rejected (`maximum`). */
  maxTags?: number;
  /** Takes a tag it already has (by default one the same but for case and accents is rejected: `duplicate`). */
  allowDuplicates?: boolean;
  /** Whether a tag may be added (trimmed, with the tags it has): `false` rejects it (`invalid`). */
  validate?: (tag: string, tags: readonly string[]) => boolean;
  /** A tag wasn't added, and why, so the page can say so (an `error`, a notification). */
  onReject?: (tag: string, reason: TagRejection) => void;
  /** Tags to suggest: those matching what is typed (ignoring case and accents) and not added yet open in a list. */
  suggestions?: readonly string[];
  /** Shown in the list when no suggestion matches what was typed. */
  empty?: ReactNode;
  /** A tag's remove button's name for screen readers (`Remove <tag>` by default). */
  removeLabel?: (tag: string) => string;
  /** The box around the label, the field box and the messages (the field's column). */
  container?: PartProperties;
  /**
   * Every tag (an outlined `Badge` one size down from the field's: 48 holds 32, 32 holds 24, 24 holds 16, 16 holds 16
   * without their outline): the field box's look first (the text on its fill when filled), then these.
   */
  tagBox?: PartProperties;
  /** Every tag's remove button (a square transparent `Button` with no background): its tag's look, size and outline first. */
  removeButton?: Partial<ButtonProperties>;
  /** The suggestions list's own properties: the field box's look first, then these. */
  listbox?: Partial<ListboxProperties>;
  /** Every suggestion's own properties: the list's look first, then these. */
  option?: PartProperties;
}
