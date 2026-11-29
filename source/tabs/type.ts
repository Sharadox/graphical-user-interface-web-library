import type { ReactNode } from "react";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { InteractiveLook } from "@sharadox/graphical-user-interface-web-library/box/type";

export interface Tab {
  value: string;
  label: ReactNode;
  content: ReactNode;
  /** An icon before its label. */
  icon?: IconName;
}

export interface TabsProperties extends InteractiveLook {
  /** The tab list's name for assistive technology. */
  label: string;
  tabs: readonly Tab[];
  /** Controlled: the chosen tab. */
  value?: string;
  /** Uncontrolled: the tab chosen at first (the first one otherwise). */
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
}
