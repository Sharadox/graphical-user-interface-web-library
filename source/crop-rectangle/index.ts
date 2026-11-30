import type {
  CropPoint,
  CropRectangle,
  PictureSize,
} from "@sharadox/graphical-user-interface-web-library/crop-rectangle/type";

const clamp = (value: number, least: number, most: number) => Math.min(Math.max(value, least), most);

/**
 * The part of a picture a crop frame shows: a rectangle of the frame's `aspectRatio` (width over height), the largest
 * that fits inside the picture at `zoom` 1 and smaller as the zoom grows, around `center`, held inside the picture.
 *
 * @example
 * cropRectangle({ width: 400, height: 200 }, 1, 2, { x: 200, y: 100 }); // { x: 150, y: 50, width: 100, height: 100 }
 */
export function cropRectangle(
  picture: PictureSize,
  aspectRatio: number,
  zoom: number,
  center: CropPoint,
): CropRectangle {
  const wider = picture.width / picture.height > aspectRatio;
  const width = (wider ? picture.height * aspectRatio : picture.width) / zoom;
  const height = (wider ? picture.height : picture.width / aspectRatio) / zoom;
  return {
    x: clamp(center.x - width / 2, 0, picture.width - width),
    y: clamp(center.y - height / 2, 0, picture.height - height),
    width,
    height,
  };
}

/**
 * A crop rectangle in whole pixels, still inside the picture.
 *
 * @example
 * roundRectangle({ x: 10.4, y: 0.6, width: 99.5, height: 100.2 }, picture); // { x: 10, y: 1, width: 100, height: 100 }
 */
export function roundRectangle(rectangle: CropRectangle, picture: PictureSize): CropRectangle {
  const width = Math.min(Math.round(rectangle.width), picture.width);
  const height = Math.min(Math.round(rectangle.height), picture.height);
  return {
    x: clamp(Math.round(rectangle.x), 0, picture.width - width),
    y: clamp(Math.round(rectangle.y), 0, picture.height - height),
    width,
    height,
  };
}
