import type { ReactNode } from "react";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

export interface Tab {
  value: string;
  label: ReactNode;
  content: ReactNode;
  /** An icon before its label. */
  icon?: IconName;
}

/**
 * Tabs: they build on Box, so every base property reaches the whole tabs box (a column of the list over the panel)
 * and wins; its parts (`list`, `tab`, `panel`) take their own, after its look.
 */
export interface TabsProperties extends Omit<BaseProperties, "defaultValue" | "onChange"> {
  /** The tab list's name for assistive technology. */
  label: string;
  tabs: readonly Tab[];
  /** Controlled: the chosen tab. */
  value?: string;
  /** Uncontrolled: the tab chosen at first (the first one otherwise). */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** The tab list's box (a row whose line runs straight under it). */
  list?: PartProperties;
  /** Every tab (an outlined, index, medium button by default; the chosen one keeps its variant and is active). A tab's own `icon` comes first. */
  tab?: PartProperties;
  /** The panel's box, showing the chosen tab's content. */
  panel?: PartProperties;
}
