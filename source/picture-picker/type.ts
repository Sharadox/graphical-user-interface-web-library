import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { CropRectangle } from "@sharadox/graphical-user-interface-web-library/crop-rectangle/type";
import type { FileDropErrors } from "@sharadox/graphical-user-interface-web-library/file-drop/type";

/** What a picture picker hands out once cropped. */
export interface CroppedPicture {
  /** The cropped picture, `outputWidth` wide, in `type`. */
  blob: Blob;
  /** The part of the original picture it shows, in the original's pixels. */
  rectangle: CropRectangle;
  /** The original file, as chosen. */
  file: File;
}

/** A picture picker builds on Box: every base property (its main box is its column), its own, and its parts'. */
export interface PicturePickerProperties extends Omit<BaseProperties, "children"> {
  /** The drop zone's button ("Choose a Picture"). */
  chooseLabel: string;
  /** What the drop zone says ("Drop a picture here, or"). */
  dropLabel?: ReactNode;
  /** The frame's name, with how to use it ("Picture: drag or use the arrow keys to move it, + and − to zoom"). */
  frameLabel: string;
  /** The zoom slider's name, heard, not seen ("Zoom"). */
  zoomLabel: string;
  /** The button before the slider that zooms out a quarter ("Zoom Out"). */
  zoomOutLabel: string;
  /** The button after the slider that zooms in a quarter ("Zoom In"). */
  zoomInLabel: string;
  /** The button that crops and hands it out ("Save"). */
  saveLabel: string;
  /** The button that goes back to choosing ("Choose Another"). */
  cancelLabel: string;
  /** The crop's width over its height (1 by default). */
  aspectRatio?: number;
  /** How far it zooms in (4 times by default). */
  maxZoom?: number;
  /** The cropped picture's width in pixels (512 by default); its height follows the aspect ratio. */
  outputWidth?: number;
  /** The cropped picture's type (`image/webp` by default). */
  type?: string;
  /** The cropped picture's quality, from 0 to 1, for lossy types (0.9 by default). */
  quality?: number;
  /** The types the drop zone takes (`image/*` by default). */
  accept?: string;
  /** The largest picture it takes, in bytes. */
  maxSize?: number;
  /** The drop zone's messages for files it turns away. */
  errors?: FileDropErrors;
  /** The cropped picture (saving shows on the save button while a promise runs). */
  onCrop: (picture: CroppedPicture) => unknown;
  /** Going back to choosing. */
  onCancel?: () => void;
  /** The drop zone (a `FileDrop`). */
  dropZone?: PartProperties;
  /** The crop frame. */
  frame?: PartProperties;
  /** The zoom's row: the minus button, the slider, the plus button. */
  zoomBox?: PartProperties;
  /** The minus button (square, an icon). */
  zoomOutButton?: PartProperties;
  /** The zoom slider's track (an adjustable `Progress`). */
  zoomSlider?: PartProperties;
  /** The plus button (square, an icon). */
  zoomInButton?: PartProperties;
  /** The save button (busy while `onCrop`'s promise runs). */
  saveButton?: PartProperties;
  /** The cancel button. */
  cancelButton?: PartProperties;
}
