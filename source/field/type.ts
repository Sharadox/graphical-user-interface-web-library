import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** What the control inside a field takes, so the label names it and the hint and error describe it. */
export interface FieldControl {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

/** A field's label, hint and error: what every field (a text field, a select…) shares and passes on to `Field`. */
export interface FieldParts {
  /** The control's name, shown above it. */
  label: ReactNode;
  /** Hides the label from sight; screen readers still read it. */
  hideLabel?: boolean;
  /** A line of help under the control. */
  hint?: ReactNode;
  /** What is wrong, in the error color; marks the control invalid. */
  error?: ReactNode;
  /** The control's id; one is made otherwise. */
  id?: string;
  /** The label's box (a `<label>`, whatever its `as`): every base property, after the field's look. */
  labelBox?: PartProperties;
  /** The hint's box (a `<p>` by default). */
  hintBox?: PartProperties;
  /** The error's box (a `<p>` in the error color by default). */
  errorBox?: PartProperties;
}

/**
 * A field: its box (around the label, the control and the messages) takes every base property; `id` is the
 * control's, and `children` draws the control.
 */
export interface FieldProperties extends Omit<BaseProperties, "children" | "id">, FieldParts {
  /** Draws the control with what it must take. */
  children: (control: FieldControl) => ReactNode;
}
