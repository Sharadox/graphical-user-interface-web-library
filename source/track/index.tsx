"use client";
import {
  Fragment,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { clamp } from "@sharadox/web-library/math/clamp";
import {
  Box,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import {
  keyboardValue,
  pointerValue,
  shareOf,
  snap,
  widestTexts,
} from "@sharadox/graphical-user-interface-web-library/track-value";
import type { TrackProperties } from "@sharadox/graphical-user-interface-web-library/track/type";
import { formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";
import styles from "./index.module.scss";

/** Whether an element reads right to left. */
const readsRightToLeft = (element: Element) => getComputedStyle(element).direction === "rtl";

/**
 * A track filled to one value (a progress bar, a slider) or between two (a range): the shared body of `Progress` and
 * `Range`. The track is the main box (outlined index 32 by default); the fill is a part, filled in its color, that
 * reaches each value's share of the range; with `adjustable` it is drawn like a `Switch` (the track 16 and left to
 * the pointer, active while dragged), each value has a knob, the switch's, at its share (role `slider`), and the fill
 * (the chosen area, from the start or from knob to knob; left to the pointer) takes the knobs in: as tall as they are,
 * its ends rounded like them, so the knobs and the chosen area are one bar whose ends are the knobs (the fill draws
 * them; a knob paints only a variant given to it); the pointer drags a knob (a press anywhere on the track moves the nearest one there) and the keyboard moves (arrows,
 * Page Up and Page Down, Home and End, by `step`), never past its neighbor. Logical: a horizontal track fills from the
 * end the text starts at, a vertical one from the bottom. The value can show beside it, above, below or inside it.
 * Like a field, its label shows above it (`hideLabel` hides it from sight only), in a row with the value at its end;
 * the label names the bar, its sliders (but those given `thumbLabels`) and the range's group. Inside, the value is
 * centered on the track and always whole (in the fill's text over the bar, the track's elsewhere); each
 * value shown is isolated (`<bdi>`), so two read first to last in either direction, and keeps the room of the widest
 * text its range can show (`widestTexts`, stacked unseen in its cell; tabular digits), so a value that grows (999 € to
 * 1000 €) never resizes the bar or what is beside it. The value shows once:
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
  // The room each value shown keeps: the widest text the range can show (its value read again only when the range or
  // the format change), so a value growing (999 € to 1000 €) never resizes the bar beside it.
  const room = useMemo(
    () => widestTexts(range, text).join("\n"),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the text follows these alone.
    [minimum, maximum, step, locale, currency, unit, unitDisplay, fractionDigits, format],
  );
  // Shown, each value is isolated, so the values read from the first to the last in either direction (a range's low
  // where its knob is: on the right in right-to-left text), whatever signs and digits they hold; each sits in one cell
  // with its room, unseen. One run of text (in a flex box, each piece alone would lose the spaces around the dash).
  const shownWords = (
    <span>
      {current.map((each, index) => (
        <Fragment key={index}>
          {index > 0 && " – "}
          <span data-reserve={room} className={styles.reserve}>
            <bdi>{text(each)}</bdi>
          </span>
        </Fragment>
      ))}
    </span>
  );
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
  // Each knob is an end of the chosen area, which draws it: it takes what the track hands what is inside it, and paints
  // only a variant given to it (a second fill over the bar would show its own corners, and darken a see-through one).
  const thumbLook: PartProperties = insidePartProperties(trackLook, thumb);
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
      {shownWords}
    </Box>
  );
  const besideValue = showValue && !indeterminate && valuePosition !== "inside";
  const insideValue = showValue && !indeterminate && valuePosition === "inside";
  const first = valuePosition === "start" || valuePosition === "above";
  const inColumn = valuePosition === "above" || valuePosition === "below";
  // Adjustable, the track is left to the pointer like a switch's, and pressed while a knob is dragged.
  const trackState = disabled ? "disabled" : !adjustable ? "enabled" : dragging === undefined ? "index" : "active";

  const trackBox = (
    <Box
      variant="outlined"
      color="index"
      size={adjustable ? 16 : 32}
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
        <Box
          as="span"
          {...(adjustable && { state: disabled ? "disabled" : "index" })}
          {...fillLook}
          data-fill=""
          className={classNames(styles.fill, fill?.className)}
        >
          {insideValue && valueWords("over")}
        </Box>
        {adjustable &&
          current.map((each, index) => (
            <Box
              key={index}
              as="span"
              state={disabled ? "disabled" : dragging === index ? "active" : "index"}
              {...thumbLook}
              style={
                {
                  ...(thumbLook.style as CSSProperties | undefined),
                  "--thumb-share": String(shareOf(each, minimum, maximum)),
                } as CSSProperties
              }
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
            {shownWords}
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
