import type { FocusEvent, ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ValidityMessages } from "@sharadox/graphical-user-interface-web-library/validity-message/type";

/** What the control inside a field takes, so the label names it and the hint and error describe it. */
export interface FieldControl {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

/**
 * One thing a field's value must be: `test` says whether the value passes, `message` what is wrong when it doesn't
 * (shown in the field's error list).
 *
 * @example
 * const rule: FieldRule<string> = { test: (value) => value.length >= 8, message: "At least 8 characters." };
 */
export interface FieldRule<Value = string> {
  /** True when the value passes. */
  test: (value: Value) => boolean;
  /** What is wrong when it doesn't, one item of the error list. */
  message: ReactNode;
}

/**
 * A field's label, hint, error and rules: what every field (a text field, a select…) shares and passes on to
 * `Field`. `Value` is what the field's rules check (a text, a number, a list of tags…).
 */
export interface FieldParts<Value = string> {
  /** The control's name, shown above it. */
  label: ReactNode;
  /** Hides the label from sight; screen readers still read it. */
  hideLabel?: boolean;
  /** A line of help under the control. */
  hint?: ReactNode;
  /** What is wrong, in the error color; marks the control invalid. It always shows, first in the error list. */
  error?: ReactNode;
  /**
   * What the value must be, each a test and the message of what is wrong. Every broken rule is one item of the error
   * list under the control, which then marks it invalid. They are checked once something was changed and the field
   * was left (focused and left untouched, nothing), or once its form is submitted (or the browser finds a control in
   * it invalid); from then on on every change, the list following what is still wrong and going once nothing is.
   */
  rules?: ReadonlyArray<FieldRule<Value>>;
  /**
   * This field's words for the browser's checks of its control (`required`, `minLength`, `type="email"`…), over the
   * site's (`InterfaceWords`) and the English ones: a sentence, its limits' names in braces filled in
   * (`{ tooShort: "Use pelo menos {minimum} caracteres." }`), or a function of them.
   */
  validityMessages?: Partial<ValidityMessages>;
  /** The control's id; one is made otherwise. */
  id?: string;
  /** The label's box (a `<label>`, whatever its `as`): every base property, after the field's look. */
  labelBox?: PartProperties;
  /** The hint's box (a `<p>` by default). */
  hintBox?: PartProperties;
  /** The error list's box (a `<ul>` in the error color by default, an `<li>` per thing wrong). */
  errorBox?: PartProperties;
}

/**
 * A field: its box (around the label, the control and the messages) takes every base property; `id` is the
 * control's, `value` what its rules check, and `children` draws the control.
 */
export interface FieldProperties<Value = string> extends Omit<BaseProperties, "children" | "id">, FieldParts<Value> {
  /** The control's current value, which the `rules` check. */
  value?: Value;
  /**
   * What a piece checked itself with `useFieldCheck` (to know before drawing whether it is invalid): the field shows
   * its messages and leaves `error`, `rules` and `value` to it.
   */
  check?: FieldCheck;
  /** Draws the control with what it must take (marked invalid while the error list shows). */
  children: (control: FieldControl) => ReactNode;
}

/** A field's check (`useFieldCheck`): its error list, and what starts the rules showing. */
export interface FieldCheck {
  /** The error list: the error passed, then every broken rule's message once checking. */
  messages: ReactNode[];
  /** Whether the list shows (the control is then invalid). */
  invalid: boolean;
  /** Whether the value breaks any rule now, shown or not (a passed `error` doesn't count): what a `Form` checks. */
  broken: boolean;
  /** Starts checking now (a submit attempt, a control the browser found invalid). */
  reveal: () => void;
  /** The focus left something in the field: checking starts when it went outside it after a change. */
  leave: (event: FocusEvent<HTMLElement>) => void;
  /** Something was typed in the field: a change, even if the value stays the same. */
  typed: () => void;
}
