import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ErrorCorrection } from "@sharadox/graphical-user-interface-web-library/qr-code-matrix/type";

/** A QR code builds on Box: every base property but content (it draws its own), and what it encodes. */
export interface QrCodeProperties extends Omit<BaseProperties, "children"> {
  /** What it encodes (an address, any text). */
  value: string;
  /** What it is, for screen readers ("Our site's address"). */
  label: string;
  /** How much of it can be lost and still read: `medium` by default, `high` with a center. */
  errorCorrection?: ErrorCorrection;
  /** The empty margin around it, in modules (4, the standard's, by default). */
  quietZone?: number;
  /** A logo or icon in the middle, over a hole left in the modules. */
  center?: ReactNode;
  /** The box holding the center (square, over the hole). */
  centerBox?: PartProperties;
}
