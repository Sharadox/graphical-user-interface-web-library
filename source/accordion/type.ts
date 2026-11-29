import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

export interface AccordionItem {
  value: string;
  title: ReactNode;
  content: ReactNode;
}

/**
 * An accordion: it builds on Box, so every base property reaches the whole accordion (a column of items) and wins;
 * its parts (`item`, `heading`, `summary`, `contentBox`) take their own, after its look.
 */
export interface AccordionProperties extends Omit<BaseProperties, "onChange"> {
  items: readonly AccordionItem[];
  /** Several open at once (one at a time by default). */
  multiple?: boolean;
  /** Controlled: the open items. */
  open?: readonly string[];
  /** Uncontrolled: the items open at first. */
  defaultOpen?: readonly string[];
  onChange?: (open: string[]) => void;
  /** The titles' heading level (3 by default), to fit the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Every item's box (outlined index by default). */
  item?: PartProperties;
  /** Every item's heading, holding its summary. */
  heading?: PartProperties;
  /** Every item's summary: the button with its title and chevron that opens and closes it. */
  summary?: PartProperties;
  /** The box around every item's content, inside its opening region. */
  contentBox?: PartProperties;
}
