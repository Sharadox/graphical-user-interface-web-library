/**
 * Every value the design system shows a button in. It sits apart from the (client) button, so server code can read
 * it.
 *
 * @example
 * BUTTON_AXES.variant; // ["filled", "outlined", "transparent", "no-background", "inline"]
 */
export const BUTTON_AXES = {
  variant: ["filled", "outlined", "transparent", "no-background", "inline"],
  state: ["index", "enabled", "hover", "active", "loading", "disabled"],
  size: ["small", "medium", "large"],
} as const;
