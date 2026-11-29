import type { InteractiveLook, Sections } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A copy button: every look, state and section of a button. */
export interface CopyButtonProperties extends InteractiveLook, Omit<Sections, "icon"> {
  /** What it copies. */
  value: string;
  /** Its name and words. */
  label: string;
  /** What it says once copied (to screen readers). */
  copiedLabel: string;
  onCopied?: () => void;
}
