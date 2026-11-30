import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** Why a file was turned away: not of an accepted type, too large, or one too many. */
export type FileRejectionReason = "type" | "size" | "count";

/** A file turned away, and why. */
export interface FileRejection {
  file: File;
  reason: FileRejectionReason;
}

/** What the drop zone says when it turns files away, one message per reason (passed in, in the page's language). */
export interface FileDropErrors {
  /** A file of a type it doesn't take ("Only pictures."). */
  type?: string;
  /** A file over `maxSize` ("Up to 5 MB."). */
  size?: string;
  /** More files than `maxFiles` ("Up to 3 files."). */
  count?: string;
}

/**
 * A file drop zone builds on Box: every base property (its main box is the zone), its own, and its parts' properties.
 */
export interface FileDropProperties extends Omit<BaseProperties, "onDrop"> {
  /** The choose button's words ("Choose a Picture"). */
  label: string;
  /** What the zone says above the button ("Drop a picture here, or"). */
  description?: ReactNode;
  /** The types it takes, as an input's `accept` says them (`image/*`, `.pdf`, `image/png,image/webp`). */
  accept?: string;
  /** Takes several files at once (one by default). */
  multiple?: boolean;
  /** The largest file it takes, in bytes. */
  maxSize?: number;
  /** The most files it takes at once (one unless `multiple`). */
  maxFiles?: number;
  /** The file input's name, for a form. */
  name?: string;
  disabled?: boolean;
  /** The files it took (never empty). */
  onFiles: (files: File[]) => void;
  /** The files it turned away, and why (never empty). */
  onReject?: (rejections: FileRejection[]) => void;
  /** The messages shown for files turned away. */
  errors?: FileDropErrors;
  /** Lists the files it took last, each with its size. */
  showFiles?: boolean;
  /** The locale the files' sizes are written in (`en` by default). */
  locale?: string;
  /** The choose button. */
  button?: PartProperties;
  /** The list of chosen files (`showFiles`). */
  fileList?: PartProperties;
  /** The box holding the messages for files turned away (in the error color). */
  errorBox?: PartProperties;
}
