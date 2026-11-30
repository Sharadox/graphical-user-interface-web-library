import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * An alert builds on Box: every base property (its title is its heading, not the HTML attribute), its own, and its
 * parts' properties.
 */
export interface AlertProperties extends Omit<BaseProperties, "title"> {
  /** A short line over its text, in its color's active color. */
  title?: ReactNode;
  /** Buttons after its text (Try Again, Review…). */
  actions?: ReactNode;
  /** Closes it: given, a close button shows (named by `closeLabel`). */
  onClose?: () => void;
  /** The close button's name ("Dismiss"). */
  closeLabel?: string;
  /** Spans its container's width (a page's top message), with square corners unless given others. */
  banner?: boolean;
  /** The box holding its body and actions (a row, `gap` 8, wrapping its actions under the body when narrow). */
  contentBox?: PartProperties;
  /** The box holding its title and text (a column from the start). */
  body?: PartProperties;
  /** The box holding its actions (`gap` 8, wrapping). */
  actionsBox?: PartProperties;
  /** Its close button (a square, transparent button in the alert's color by default). */
  closeButton?: PartProperties;
}
