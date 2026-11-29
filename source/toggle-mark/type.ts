import type { InputHTMLAttributes, ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** What goes to the native input rather than the mark: its form, its id, its focus. */
type InputAttribute =
  "id" | "name" | "value" | "disabled" | "required" | "form" | "autoFocus" | "tabIndex" | "onFocus" | "onBlur";

/**
 * A checkbox's or a radio's mark and label: the same look for both. It builds on Box: every base property goes to
 * its mark and wins over its defaults; the input's own attributes go to the native input.
 */
export interface ToggleMarkProperties
  extends
    Omit<BaseProperties, InputAttribute | "children" | "onChange" | "defaultChecked">,
    Pick<InputHTMLAttributes<HTMLInputElement>, InputAttribute> {
  type: "checkbox" | "radio";
  label: ReactNode;
  /** Whether it is checked (the owner keeps the state). */
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The `<label>` around the mark and its words (always a `<label>`, so a click on the words checks it). */
  container?: PartProperties;
  /** The box of the words beside the mark. */
  labelBox?: PartProperties;
}
