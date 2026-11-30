import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/** One step of a flow: its name and, under it, a few words. */
export interface Step {
  label: ReactNode;
  description?: ReactNode;
}

/** A row of steps, or a column. */
export type StepsOrientation = "horizontal" | "vertical";

/** Whether a step is behind, at or ahead of the current one. */
export type StepStatus = "done" | "current" | "upcoming";

/**
 * A step indicator builds on Box: every base property reaches its list (an `ol`) and wins over its defaults; its parts
 * take their own, after its look.
 */
export interface StepsProperties extends Omit<BaseProperties, "onChange"> {
  /** The list's name for screen readers ("Checkout"). */
  label: string;
  steps: readonly Step[];
  /** The index of the current step (0 the first); the ones before it are done. */
  current: number;
  /** What a done step's check says to screen readers ("Done"). */
  doneLabel: string;
  /** Going back: done steps become buttons, telling which one was pressed. */
  onStepClick?: (index: number) => void;
  /**
   * A row or a column, for every width or per breakpoint: by default a column on phones and a row from 640 pixels wide
   * (`{ base: "vertical", 640: "horizontal" }`).
   */
  orientation?: Responsive<StepsOrientation>;
  /** Every step's box (an `li`). */
  step?: PartProperties;
  /** What every step shows (its marker, its label and description): a row; a button for done steps when clickable. */
  stepContent?: PartProperties;
  /** A clickable done step's button (transparent), over `stepContent`. */
  stepButton?: PartProperties;
  /** Every step's marker: its number, or a check once done (an outlined square, active on the current step). */
  marker?: PartProperties;
  /** Every step's label. */
  labelBox?: PartProperties;
  /** Every step's description. */
  descriptionBox?: PartProperties;
  /** The line after every step but the last, in the line style. */
  connector?: PartProperties;
}
