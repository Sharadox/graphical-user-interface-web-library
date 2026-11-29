import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * Code boxes build on Box: every base property for the group (a row of its boxes), its own, and its digit boxes'
 * (each an exactly square, medium outlined index field box by default, taking the group's color, color style, corner, line, size and
 * glass).
 */
export interface CodeBoxesProperties extends Omit<BaseProperties, "children"> {
  /** The group's name ("Code"); each box reads "Code, digit 3 of 6". */
  label: string;
  /** "digit" and "of", in the reader's language. */
  digitLabel: string;
  ofLabel: string;
  /** The hidden field's name, for forms. */
  name?: string;
  length?: number;
  /** Once every box has its digit. */
  onComplete?: (code: string) => void;
  /** Every box in the error color, marked invalid. */
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
  /** Focuses the first box. */
  autoFocus?: boolean;
  /** Each digit's box: any look and state (`variant`, `state`, `glow`…), over the group's. */
  digit?: PartProperties;
}
