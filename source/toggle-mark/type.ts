import type { InputHTMLAttributes, ReactNode } from "react";
import type { InteractiveLook } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A checkbox's or a radio's mark and label: the same look for both. */
export interface ToggleMarkProperties
  extends
    InteractiveLook,
    Omit<InputHTMLAttributes<HTMLInputElement>, "color" | "size" | "type" | "onChange" | "checked" | "defaultChecked"> {
  type: "checkbox" | "radio";
  label: ReactNode;
  /** Whether it is checked (the owner keeps the state). */
  checked: boolean;
  onChange: (checked: boolean) => void;
}
