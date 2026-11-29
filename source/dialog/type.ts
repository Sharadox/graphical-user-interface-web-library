import type { PieceLook } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ReactNode } from "react";

/** A dialog: its panel takes every look (an outlined index panel on the background by default). */
export interface DialogProperties extends PieceLook {
  open: boolean;
  /** Escape, the close button or a click on the backdrop. */
  onClose: () => void;
  title: string;
  /** The close button's name ("Close"). */
  closeLabel: string;
  children: ReactNode;
}
