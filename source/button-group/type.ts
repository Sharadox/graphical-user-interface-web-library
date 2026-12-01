import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * Buttons joined into one: every base property of a box (the group's look goes to its buttons, its layout to the group
 * itself), what names it, and how it is laid out and reached.
 */
export interface ButtonGroupProperties extends BaseProperties {
  /** The group's name for assistive technology ("Text Formatting", "View"). */
  label: string;
  /**
   * A toolbar (`role="toolbar"`): one stop in the tab order, the arrow keys moving among its buttons (wrapping around),
   * Home and End to the ends. Without it, a group (`role="group"`) whose buttons are each a tab stop: a segmented row.
   */
  toolbar?: boolean;
  /** Side by side (`horizontal`, the default) or stacked (`vertical`), for every width or per breakpoint; `direction` wins. */
  orientation?: Responsive<"horizontal" | "vertical">;
}
