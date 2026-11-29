import type { InteractiveLook } from "@sharadox/graphical-user-interface-web-library/box/type";
/** One box per digit, each taking every look and state (a large outlined index box by default). */
export interface CodeBoxesProperties extends InteractiveLook {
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
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
}
