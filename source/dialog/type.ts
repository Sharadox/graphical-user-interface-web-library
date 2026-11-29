import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ReactNode } from "react";

/**
 * A dialog: it builds on Box, so every base property reaches its panel (an outlined index panel on the background by
 * default) and wins; its parts (`header`, `closeButton`) take their own, after the panel's look.
 */
export interface DialogProperties extends Omit<BaseProperties, "title"> {
  open: boolean;
  /** Escape, the close button or a click on the backdrop. */
  onClose: () => void;
  /** The dialog's heading, which names it. */
  title: string;
  /** The close button's name ("Close"). */
  closeLabel: string;
  children: ReactNode;
  /** The header's box (the title and the close button, a row between them). */
  header?: PartProperties;
  /** The close button (a square, outlined index button with the close icon by default). */
  closeButton?: PartProperties;
}
