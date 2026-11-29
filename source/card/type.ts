import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A card builds on Box: every base property (its title is its heading, not the HTML attribute), its own, and its
 * parts' properties.
 */
export interface CardProperties extends Omit<BaseProperties, "title"> {
  /** The card's heading. */
  title?: ReactNode;
  /** Its level (`h2` by default), to fit the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons beside the content, centered on the card's height. */
  action?: ReactNode;
  /** The box holding its title, description and content (a column from the start, `gap` 8). */
  body?: PartProperties;
  /** The box holding its action (`gap` 8, wrapping). */
  actionBox?: PartProperties;
}
