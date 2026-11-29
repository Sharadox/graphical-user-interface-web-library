import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { InteractiveLook } from "@sharadox/graphical-user-interface-web-library/box/type";

export interface ChoiceOption {
  value: string;
  label: string;
  /** An icon before its words. */
  icon?: IconName;
}

/** One choice among a few, side by side: every look for its options (their variant until chosen, then filled). */
export interface ChoiceProperties extends InteractiveLook {
  /** The group's name for screen readers. */
  label: string;
  options: readonly ChoiceOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}
