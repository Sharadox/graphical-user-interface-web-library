"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { cropRectangle, roundRectangle } from "@sharadox/graphical-user-interface-web-library/crop-rectangle";
import { FileDrop } from "@sharadox/graphical-user-interface-web-library/file-drop";
import { Progress } from "@sharadox/graphical-user-interface-web-library/progress";
import type { CropPoint, PictureSize } from "@sharadox/graphical-user-interface-web-library/crop-rectangle/type";
import type { ProgressProperties } from "@sharadox/graphical-user-interface-web-library/progress/type";
import type { PicturePickerProperties } from "@sharadox/graphical-user-interface-web-library/picture-picker/type";
import styles from "./index.module.scss";

/**
 * How much a key press (+, −) or a button zooms, how far the slider's own step goes, and how far a key press moves the
 * picture (a share of what the frame shows).
 */
const ZOOM_STEP = 0.25;
const SLIDER_STEP = 0.05;
const MOVE_STEP = 0.05;
/** How fast the wheel zooms, per pixel it turns. */
const WHEEL_ZOOM = 0.002;

/** The pointers pressed on each frame, where they are: kept apart from rendering. */
const POINTERS = new WeakMap<Element, Map<number, CropPoint>>();
const pointersOn = (frame: Element) => {
  if (!POINTERS.has(frame)) POINTERS.set(frame, new Map());
  return POINTERS.get(frame)!;
};
const distance = ([first, second]: CropPoint[]) => Math.hypot(first!.x - second!.x, first!.y - second!.y);

/** The arrow keys, each with which way it moves the crop. */
const ARROWS: Record<string, CropPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** A zoom as a percentage of the picture's size at first ("150%"). */
const zoomText = (zoom: number) => `${Math.round(zoom * 100)}%`;

/** A percentage, for a style. */
const percent = (value: number) => `${value * 100}%`;

/**
 * Picks a picture and crops it: first a drop zone for one picture (`FileDrop`: `accept`, `maxSize`, `errors`), then
 * the whole picture in a square-cornered frame of its shape (whatever the corner style, so nothing of it is cut off),
 * the part it crops (of `aspectRatio`, square by default; at first the largest that fits, centered) outlined over it
 * in three cyan lines, one per corner style (square, rounded with the rounded style's radius, and circle), so it shows
 * how each would cut it. Drag to move the crop, pinch or turn the wheel to zoom, or use the zoom slider (the library's
 * own `Progress`, adjustable: 1 to `maxZoom`, read as a percent) between a minus and a plus button (a quarter each,
 * disabled at the limits); from the keyboard, the frame takes the focus, the arrow keys move the crop and + and − zoom.
 * It never leaves the picture's edges. Save draws the part cropped on a canvas, `outputWidth` wide in `type` (webp,
 * 512, by default), and hands out the blob, the rectangle it took (in the original's pixels) and the original file
 * through `onCrop` (busy while a promise it returns runs); no uploading. Choose Another goes back to the drop zone.
 *
 * It builds on Box: every base property reaches its column and wins over its defaults (index, medium, 16 apart). Its
 * parts, `dropZone`, `frame`, `zoomBox` (the zoom's row), `zoomOutButton`, `zoomSlider` (the slider's track),
 * `zoomInButton`, `saveButton` and `cancelButton`, take its color (on a filled column, the text on its fill), color
 * style, corner, line, size and glass, then their own.
 *
 * @example
 * <PicturePicker chooseLabel="Choose a Picture" frameLabel="Picture: drag or use the arrow keys…" zoomLabel="Zoom"
 *   zoomOutLabel="Zoom Out" zoomInLabel="Zoom In" saveLabel="Save" cancelLabel="Choose Another"
 *   onCrop={({ blob }) => upload(blob)} />
 */
export function PicturePicker({
  chooseLabel,
  dropLabel,
  frameLabel,
  zoomLabel,
  zoomOutLabel,
  zoomInLabel,
  saveLabel,
  cancelLabel,
  aspectRatio = 1,
  maxZoom = 4,
  outputWidth = 512,
  type = "image/webp",
  quality = 0.9,
  accept = "image/*",
  maxSize,
  errors,
  onCrop,
  onCancel,
  dropZone,
  frame,
  zoomBox,
  zoomOutButton,
  zoomSlider,
  zoomInButton,
  saveButton,
  cancelButton,
  className,
  ...base
}: PicturePickerProperties) {
  const [file, setFile] = useState<File>();
  const [address, setAddress] = useState<string>();
  const [size, setSize] = useState<PictureSize>();
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<CropPoint>({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const frameElement = useRef<HTMLElement>(null);
  const imageId = useId();
  // The picture's address lives as long as it is shown.
  useEffect(() => {
    if (address === undefined) return;
    return () => URL.revokeObjectURL(address);
  }, [address]);
  const rectangle = size && cropRectangle(size, aspectRatio, zoom, center);
  /** Moves and zooms, held to 1–maxZoom and to the picture's edges. */
  const view = (nextZoom: number, nextCenter: CropPoint) => {
    if (!size) return;
    const held = Math.min(Math.max(nextZoom, 1), maxZoom);
    const shown = cropRectangle(size, aspectRatio, held, nextCenter);
    setZoom(held);
    setCenter({ x: shown.x + shown.width / 2, y: shown.y + shown.height / 2 });
  };
  // The wheel zooms without scrolling the page: a listener that may prevent it (React's are passive).
  useEffect(() => {
    const element = frameElement.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      view(zoom * Math.exp(-event.deltaY * WHEEL_ZOOM), center);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  });
  const choose = ([chosen]: File[]) => {
    setFile(chosen);
    setAddress(URL.createObjectURL(chosen!));
    setSize(undefined);
    setZoom(1);
  };
  const cancel = () => {
    setFile(undefined);
    setAddress(undefined);
    setSize(undefined);
    onCancel?.();
  };
  const save = async () => {
    const shown = roundRectangle(rectangle!, size!);
    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = Math.round(outputWidth / aspectRatio);
    const picture = document.getElementById(imageId) as HTMLImageElement;
    canvas
      .getContext("2d")
      ?.drawImage(picture, shown.x, shown.y, shown.width, shown.height, 0, 0, canvas.width, canvas.height);
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      if (blob) await onCrop({ blob, rectangle: shown, file: file! });
    } finally {
      setSaving(false);
    }
  };
  const move = (by: CropPoint, scale: number) => view(zoom, { x: center.x + by.x * scale, y: center.y + by.y * scale });
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    if (!rectangle) return;
    const arrow = ARROWS[event.key];
    if (arrow) move({ x: arrow.x * rectangle.width, y: arrow.y * rectangle.height }, MOVE_STEP);
    else if (event.key === "+" || event.key === "=") view(zoom + ZOOM_STEP, center);
    else if (event.key === "-" || event.key === "−") view(zoom - ZOOM_STEP, center);
    else return;
    event.preventDefault();
  };
  const press = (event: PointerEvent<HTMLElement>) => {
    if (!rectangle) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointersOn(event.currentTarget).set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    const pointers = pointersOn(event.currentTarget);
    const before = pointers.get(event.pointerId);
    if (!before) return;
    const was = [...pointers.values()];
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size >= 2) {
      view((zoom * distance([...pointers.values()])) / distance(was), center);
      return;
    }
    // Frame pixels to picture pixels: the whole picture is as wide as the frame.
    const scale = size!.width / event.currentTarget.getBoundingClientRect().width;
    move({ x: event.clientX - before.x, y: event.clientY - before.y }, scale);
  };
  const release = (event: PointerEvent<HTMLElement>) => pointersOn(event.currentTarget).delete(event.pointerId);
  const inside = (part: typeof frame) => insidePartProperties(base, part);
  const framePart = inside(frame);
  const zoomPart = inside(zoomBox);
  // The part cropped, on the whole picture.
  const cropStyle: CSSProperties | undefined = rectangle && {
    width: percent(rectangle.width / size!.width),
    height: percent(rectangle.height / size!.height),
    left: percent(rectangle.x / size!.width),
    top: percent(rectangle.y / size!.height),
  };
  return (
    <Box
      color="index"
      size="medium"
      direction="top-to-bottom"
      gap={16}
      {...defined(base)}
      className={classNames(styles.picker, className)}
    >
      {address === undefined ? (
        <FileDrop
          label={chooseLabel}
          description={dropLabel}
          accept={accept}
          maxSize={maxSize}
          errors={errors}
          onFiles={choose}
          {...inside(dropZone)}
        />
      ) : (
        <>
          <Box
            variant="outlined"
            color="index"
            padding={0}
            {...ownProperties(framePart, {
              role: "group",
              "aria-label": frameLabel,
              tabIndex: 0,
              "data-picture-frame": "",
              className: classNames(styles.frame, framePart.className),
              // The picture's own shape once known (the crop's until then).
              style: {
                ...framePart.style,
                ...(size
                  ? {
                      aspectRatio: `${size.width} / ${size.height}`,
                      "--picture-ratio": String(size.width / size.height),
                    }
                  : { aspectRatio: String(aspectRatio) }),
              },
              onKeyDown: keys,
              onPointerDown: press,
              onPointerMove: drag,
              onPointerUp: release,
              onPointerCancel: release,
            })}
            ref={frameElement}
          >
            {/* A plain image: a picture chosen on the device has a blob address, which next/image can't optimize. */}
            <img
              id={imageId}
              src={address}
              alt=""
              draggable={false}
              className={styles.image}
              onLoad={(event) => {
                const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
                // Loaded: its largest part that fits, around its center.
                setSize({ width, height });
                setCenter({ x: width / 2, y: height / 2 });
              }}
            />
            {/* The part cropped, outlined as each corner style would cut it. */}
            {cropStyle && (
              <span aria-hidden="true" data-picture-crop="" className={styles.crop} style={cropStyle}>
                {(["square", "rounded", "circle"] as const).map((corner) => (
                  <span key={corner} data-crop-corner={corner} className={styles.outline} />
                ))}
              </span>
            )}
          </Box>
          <Box gap={8} {...zoomPart} data-picture-zoom="" className={classNames(styles.zoom, zoomPart.className)}>
            <Button
              square
              icon="minus"
              {...ownProperties(inside(zoomOutButton), {
                "aria-label": zoomOutLabel,
                disabled: !size || zoom <= 1,
                onClick: () => view(zoom - ZOOM_STEP, center),
              })}
            />
            <Progress
              {...(inside(zoomSlider) as Partial<ProgressProperties>)}
              label={zoomLabel}
              hideLabel
              adjustable
              minimum={1}
              maximum={maxZoom}
              step={SLIDER_STEP}
              value={zoom}
              format={zoomText}
              disabled={!size}
              onChange={(next) => view(next, center)}
              column={{ className: styles.slider }}
            />
            <Button
              square
              icon="plus"
              {...ownProperties(inside(zoomInButton), {
                "aria-label": zoomInLabel,
                disabled: !size || zoom >= maxZoom,
                onClick: () => view(zoom + ZOOM_STEP, center),
              })}
            />
          </Box>
          <Box gap={16} wrap="wrap" className={styles.actions}>
            <Button
              {...ownProperties(inside(saveButton), {
                loading: saving,
                disabled: !size,
                "data-picture-save": "",
                onClick: save,
              })}
            >
              {saveLabel}
            </Button>
            <Button {...ownProperties(inside(cancelButton), { "data-picture-cancel": "", onClick: cancel })}>
              {cancelLabel}
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}
