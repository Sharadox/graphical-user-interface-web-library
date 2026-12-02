import { SIZES } from "@sharadox/graphical-user-interface-web-library/size";

/**
 * Every value the design system shows a button in. It sits apart from the (client) button, so server code can read
 * it.
 *
 * @example
 * BUTTON_AXES.variant; // ["filled", "outlined", "transparent", "inline"]
 */
export const BUTTON_AXES = {
  variant: ["filled", "outlined", "transparent", "inline"],
  background: ["index", "none"],
  state: ["index", "enabled", "hover", "active", "loading", "disabled"],
  size: SIZES,
} as const;
