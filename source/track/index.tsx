"use client";
import { useId, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { clamp } from "@sharadox/web-library/math/clamp";
import {
  Box,
  insidePartProperties,
  isFilled,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import { keyboardValue, pointerValue, shareOf, snap } from "@sharadox/graphical-user-interface-web-library/track-value";
import type { TrackProperties } from "@sharadox/graphical-user-interface-web-library/track/type";
import { formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";
import styles from "./index.module.scss";

/** Whether an element reads right to left. */
const readsRightToLeft = (element: Element) => getComputedStyle(element).direction === "rtl";

/**
 * A track filled to one value (a progress bar, a slider) or between two (a range): the shared body of `Progress` and
 * `Range`. The track is the main box (outlined index medium by default); the fill is a part, filled in its color, that
 * reaches each value's share of the range; with `adjustable`, each value has a thumb on the fill (role `slider`) that
 * the pointer drags (a press anywhere on the track moves the nearest one there) and the keyboard moves (arrows,
 * Page Up and Page Down, Home and End, by `step`), never past its neighbor. Logical: a horizontal track fills from the
 * end the text starts at, a vertical one from the bottom. The value can show beside it, above, below or inside it.
 * Like a field, its label shows above it (`hideLabel` hides it from sight only), in a row with the value at its end;
 * the label names the bar, its sliders (but those given `thumbLabels`) and the range's group. The value shows once:
 * in that row, or, with `showValue`, only where `valuePosition` puts it (beside the bar or inside it).
 *
 * @example
 * <Track label="Volume" adjustable defaultValue={[40]} onChange={([volume]) => setVolume(volume)} />
 */
export function Track(properties: TrackProperties) {
  const {
    label,
    hideLabel = false,
    minimum = 0,
    maximum = 100,
    step = 1,
    orientation = "horizontal",
    showValue = false,
    valuePosition = orientation === "horizontal" ? "end" : "below",
    disabled = false,
    column,
    header,
    labelBox,
    headerValueBox,
    container,
    fill,
    thumb,
    valueBox,
    value,
    defaultValue,
    onChange,
    adjustable = false,
    indeterminate: sweeping = false,
    thumbLabels = [],
    names = [],
    between = false,
    containerRole,
    locale,
    currency,
    unit,
    unitDisplay,
    fractionDigits,
    format,
    ...given
  } = properties;
  // Aria attributes go to what a screen reader reads: the progress bar, or each slider.
  const { aria, rest: base } = splitAria(given);
  // The visible label (or, hidden, the one screen readers read) names the bar, the sliders and the group.
  const labelId = `${useId()}-label`;
  const [own, setOwn] = useState<readonly number[]>(defaultValue);
  const [dragging, setDragging] = useState<number | undefined>(undefined);
  const current = value ?? own;
  const indeterminate = sweeping && !adjustable;
  const range = { minimum, maximum, step };
  const valueFormat = { locale, currency, unit, unitDisplay, fractionDigits, format };
  const text = (each: number) => formatValue(each, valueFormat, shareOf(each, minimum, maximum));
  const shown = current.map(text).join(" – ");
  const start = between ? shareOf(current[0]!, minimum, maximum) : 0;
  const end = shareOf(current[current.length - 1]!, minimum, maximum);

  /** Moves one value, held between its neighbors (or the ends); nothing happens when it stays where it was. */
  const change = (index: number, next: number) => {
    const low = current[index - 1] ?? minimum;
    const high = current[index + 1] ?? maximum;
    const moved = clamp(snap(next, range), low, high);
    if (moved === current[index]) return;
    const values = current.map((each, position) => (position === index ? moved : each));
    if (value === undefined) setOwn(values);
    onChange?.(values);
  };

  /** The value under the pointer, along the rail from where the value starts. */
  const valueAt = (event: ReactPointerEvent<HTMLElement>) => {
    const rail = event.currentTarget.querySelector(":scope > [data-rail]")!;
    const { left, right, bottom, width, height } = rail.getBoundingClientRect();
    if (orientation === "vertical") return pointerValue(bottom - event.clientY, height, width, range);
    const position = readsRightToLeft(event.currentTarget) ? right - event.clientX : event.clientX - left;
    return pointerValue(position, width, height, range);
  };

  const press = (event: ReactPointerEvent<HTMLElement>) => {
    if (disabled || event.button !== 0) return;
    // The track takes the press, not the page: no selection, and the focus goes to the thumb it moves.
    event.preventDefault();
    const next = valueAt(event);
    // The nearest thumb; where two meet, the one on the side the press is.
    const index = current.reduce(
      (nearest, each, position) =>
        Math.abs(each - next) < Math.abs(current[nearest]! - next) ||
        (each === current[nearest] && next > each && position > nearest)
          ? position
          : nearest,
      0,
    );
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(index);
    event.currentTarget.querySelectorAll<HTMLElement>("[data-thumb]")[index]!.focus();
    change(index, next);
  };

  const release = () => setDragging(undefined);

  // What is drawn on the track (the fill, the value inside) takes the text on its fill when it is filled; what is
  // drawn on the fill (the thumbs, the value over it), the text on the fill.
  const trackLook: PartProperties = { variant: "outlined", ...base };
  const fillLook: PartProperties = { variant: "filled", ...insidePartProperties(trackLook, fill) };
  // A thumb on the fill takes the text on it; on a fill that is itself the text on a filled track, the track's color.
  const thumbLook = isFilled(trackLook.variant)
    ? { color: base.color ?? "index", ...partProperties(base, thumb) }
    : insidePartProperties(fillLook, thumb);
  const places = {
    beside: { look: partProperties(base, valueBox), className: undefined },
    under: { look: insidePartProperties(trackLook, valueBox), className: styles.under },
    over: { look: insidePartProperties(fillLook, valueBox), className: styles.over },
  };
  const valueWords = (place: keyof typeof places) => (
    <Box
      as="span"
      {...places[place].look}
      aria-hidden="true"
      data-value=""
      {...(place === "over" && { "data-over-fill": "" })}
      className={classNames(styles.value, places[place].className, valueBox?.className)}
    >
      {shown}
    </Box>
  );
  const besideValue = showValue && !indeterminate && valuePosition !== "inside";
  const insideValue = showValue && !indeterminate && valuePosition === "inside";
  const first = valuePosition === "start" || valuePosition === "above";
  const inColumn = valuePosition === "above" || valuePosition === "below";
  const trackState = disabled ? "disabled" : adjustable ? "index" : "enabled";

  const trackBox = (
    <Box
      variant="outlined"
      color="index"
      size="medium"
      state={trackState}
      {...ownProperties(base, {
        ...(!adjustable && {
          role: "progressbar",
          "aria-labelledby": labelId,
          "aria-valuemin": minimum,
          "aria-valuemax": maximum,
          ...(!indeterminate && { "aria-valuenow": current[0], "aria-valuetext": shown }),
          ...aria,
        }),
        ...(adjustable && {
          "data-adjustable": "",
          onPointerDown: press,
          onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
            if (dragging !== undefined) change(dragging, valueAt(event));
          },
          onPointerUp: release,
          onPointerCancel: release,
        }),
        ...(indeterminate && { "data-indeterminate": "" }),
        ...(dragging !== undefined && { "data-dragging": "" }),
        "data-track": "",
        "data-orientation": orientation,
        style: {
          ...(base.style as CSSProperties | undefined),
          "--track-start": String(start),
          "--track-end": String(end),
          "--track-thumb": adjustable ? "1" : "0",
        } as CSSProperties,
        className: classNames(styles.track, base.className),
      })}
    >
      <span className={styles.rail} data-rail="">
        {insideValue && valueWords("under")}
        <Box as="span" {...fillLook} data-fill="" className={classNames(styles.fill, fill?.className)}>
          {insideValue && valueWords("over")}
          {adjustable &&
            current.map((each, index) => (
              <Box
                key={index}
                as="span"
                variant="filled"
                state={disabled ? "disabled" : dragging === index ? "active" : "index"}
                {...thumbLook}
                role="slider"
                {...(!disabled && { tabIndex: 0 })}
                {...(thumbLabels[index] === undefined
                  ? { "aria-labelledby": labelId }
                  : { "aria-label": thumbLabels[index] })}
                aria-valuemin={current[index - 1] ?? minimum}
                aria-valuemax={current[index + 1] ?? maximum}
                aria-valuenow={each}
                aria-valuetext={text(each)}
                aria-orientation={orientation}
                {...(disabled && { "aria-disabled": "true" })}
                {...aria}
                onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
                  if (disabled) return;
                  const next = keyboardValue(event.key, each, {
                    ...range,
                    orientation,
                    rightToLeft: readsRightToLeft(event.currentTarget),
                  });
                  if (next === undefined) return;
                  event.preventDefault();
                  change(index, next);
                }}
                data-thumb=""
                data-thumb-at={index === 0 && current.length > 1 ? "start" : "end"}
                className={classNames(styles.thumb, thumb?.className)}
              />
            ))}
        </Box>
      </span>
    </Box>
  );

  return (
    <Box
      direction="top-to-bottom"
      align="stretch"
      gap={8}
      {...partProperties(base, column)}
      data-orientation={orientation}
      className={classNames(styles.column, column?.className)}
    >
      <Box
        justify="space-between"
        align="baseline"
        gap={8}
        {...partProperties(base, header)}
        data-header=""
        {...(hideLabel && { "data-hidden": "" })}
        className={classNames(styles.header, header?.className)}
      >
        <Box
          as="span"
          justify="start"
          textAlign="start"
          {...fieldParts(base, { labelBox }).labelBox}
          id={labelId}
          data-label=""
          className={classNames(styles.label, labelBox?.className)}
        >
          {label}
        </Box>
        {!indeterminate && !showValue && (
          <Box
            as="span"
            {...partProperties(base, headerValueBox)}
            aria-hidden="true"
            data-header-value=""
            className={classNames(styles.value, headerValueBox?.className)}
          >
            {shown}
          </Box>
        )}
      </Box>
      <Box
        direction={inColumn ? "top-to-bottom" : "left-to-right"}
        align={inColumn && orientation === "horizontal" ? "stretch" : "center"}
        gap={8}
        {...partProperties(base, container)}
        {...(containerRole && { role: containerRole, "aria-labelledby": labelId })}
        data-progress=""
        data-orientation={orientation}
        className={classNames(styles.container, container?.className)}
      >
        {besideValue && first && valueWords("beside")}
        {trackBox}
        {besideValue && !first && valueWords("beside")}
        {names.map(
          (name, index) =>
            name && <input key={name} type="hidden" name={name} value={current[index]} disabled={disabled} />,
        )}
      </Box>
    </Box>
  );
}
