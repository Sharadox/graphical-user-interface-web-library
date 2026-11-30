/** A rectangle on a picture, in its own pixels, from its top left. */
export interface CropRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A point on a picture, in its own pixels. */
export interface CropPoint {
  x: number;
  y: number;
}

/** A picture's size, in its own pixels. */
export interface PictureSize {
  width: number;
  height: number;
}
