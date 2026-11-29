import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";

/**
 * What an element's attributes and the control's share, given to the control: its value at first, its focus and
 * typing, and its events of change, focus, keys and the clipboard. Everything else a box takes goes to the field box.
 */
export type SharedControlAttribute =
  | "defaultValue"
  | "autoFocus"
  | "autoCapitalize"
  | "autoCorrect"
  | "enterKeyHint"
  | "inputMode"
  | "spellCheck"
  | "tabIndex"
  | "onChange"
  | "onInput"
  | "onBeforeInput"
  | "onInvalid"
  | "onSelect"
  | "onFocus"
  | "onBlur"
  | "onKeyDown"
  | "onKeyUp"
  | "onPaste"
  | "onCopy"
  | "onCut"
  | "onCompositionStart"
  | "onCompositionUpdate"
  | "onCompositionEnd";

/** What a text field shares, one line or many: the field box's base properties, its parts, and its own. */
interface TextFieldBase extends Omit<BaseProperties, SharedControlAttribute | "children" | "id">, FieldParts {
  /** The box around the label, the field box and the messages (the field's column). */
  container?: PartProperties;
}

/** A control's own attributes (a box takes the others, and keeps `size` and `wrap` for its looks). */
type ControlAttributes<Attributes> = Omit<Attributes, keyof BaseProperties> &
  Pick<Attributes, SharedControlAttribute & keyof Attributes>;

/**
 * A text field: one line, or with `multiline` a text area. It builds on Box: every base property goes to its field
 * box and wins; the input's or text area's own attributes (`name`, `type`, `value`, `onChange`…) go to it.
 */
export type TextFieldProperties =
  | (TextFieldBase & ControlAttributes<InputHTMLAttributes<HTMLInputElement>> & { multiline?: false })
  | (TextFieldBase &
      ControlAttributes<TextareaHTMLAttributes<HTMLTextAreaElement>> & {
        /** Many lines: a text area, `rows` high (3 by default), growing taller by hand. */
        multiline: true;
      });
