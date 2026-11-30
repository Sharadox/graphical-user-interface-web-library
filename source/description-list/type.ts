import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/** How a description list lays out each row: its label beside its value, or above it. */
export type DescriptionListOrientation = "horizontal" | "vertical";

/** One row: a label and its value, read-only. */
export interface DescriptionItem {
  /** Tells the rows apart (React's key). */
  id: string;
  /** What the value is ("Email"). */
  label: ReactNode;
  /** The value itself. */
  value?: ReactNode;
  /** The value is still on its way: a skeleton the size of the value shows instead. */
  loading?: boolean;
  /** How wide the awaited value is, in any CSS length ("8ch" by default). */
  skeletonWidth?: string;
  /** A button for this row (a copy button, an edit button), centered on the row's height. */
  action?: ReactNode;
}

/**
 * A description list builds on Box: every base property but content (it draws its items), its own, and its parts'
 * properties.
 */
export interface DescriptionListProperties extends Omit<BaseProperties, "children"> {
  items: readonly DescriptionItem[];
  /** `horizontal` (label beside value, the default) or `vertical` (label above), for every width or per breakpoint. */
  orientation?: Responsive<DescriptionListOrientation>;
  /** What screen readers hear for a value still loading ("Loading…"); left out, its skeleton is silent. */
  loadingLabel?: string;
  /** Each row's box (a `div` grouping its label, value and action). */
  row?: PartProperties;
  /** Each label's box (a `dt`). */
  labelBox?: PartProperties;
  /** Each value's box (a `dd`). */
  valueBox?: PartProperties;
  /** Each action's box (`gap` 8). */
  actionBox?: PartProperties;
}
