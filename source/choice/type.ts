import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

export interface ChoiceOption {
  value: string;
  label: string;
  /** An icon before its words. */
  icon?: IconName;
}

/**
 * One choice among a few, side by side. It builds on Box: every base property goes to the group's box and wins over
 * its defaults; its options take its look, then their `option` part's (their variant; the chosen one active).
 */
export interface ChoiceProperties extends Omit<BaseProperties, "children" | "onChange"> {
  /** The group's name for screen readers. */
  label: string;
  options: readonly ChoiceOption[];
  value: string;
  onChange: (value: string) => void;
  /** Every option's button: every property of a `Button` (transparent, index and medium by default; the chosen one active). */
  option?: Partial<ButtonProperties>;
}
