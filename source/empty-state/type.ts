import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * An empty state builds on Box: every base property (its `title` is its heading, its `icon` its illustration), its
 * own, and its parts' properties.
 */
export interface EmptyStateProperties extends Omit<BaseProperties, "title"> {
  /** What is empty, as a heading ("No Members Yet"). */
  title: ReactNode;
  /** Its level (`h2` by default), to fit the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** A sentence or two under the title: why it is empty, what to do. */
  text?: ReactNode;
  /** What to do about it (buttons, links), centered under the text. */
  actions?: ReactNode;
  /** A picture of its own over the title (an image, a drawing); the `icon` shows when there is none. */
  illustration?: ReactNode;
  /** The box holding the illustration or the icon (32 pixels, in its color). */
  illustrationBox?: PartProperties;
  /** The heading's box. */
  titleBox?: PartProperties;
  /** The text's box (a paragraph). */
  textBox?: PartProperties;
  /** The actions' box (a row, `gap` 8, wrapping). */
  actionsBox?: PartProperties;
}
