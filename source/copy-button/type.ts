import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

/**
 * A copy button builds on its button (and so on Box): every button property but its content and icon (its words and
 * the copy icon, then a check), and what it copies.
 */
export interface CopyButtonProperties extends Omit<ButtonProperties, "children" | "icon" | "value"> {
  /** What it copies. */
  value: string;
  /** Its name and words. */
  label: string;
  /** What it says once copied (to screen readers). */
  copiedLabel: string;
  onCopied?: () => void;
}
