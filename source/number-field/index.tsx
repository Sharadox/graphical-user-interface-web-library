"use client";
import { useState } from "react";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field, fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import type { NumberFieldProperties } from "@sharadox/graphical-user-interface-web-library/number-field/type";
import styles from "./index.module.scss";

/** How many decimals a step has, so 0.1 + 0.2 shows 0.3. */
const decimals = (step: number) => (String(step).split(".")[1] ?? "").length;

/**
 * A number field: a number input between a minus and a plus button (transparent with no background, index, in the index state and square by default; the error's color with an error; on a filled field the text on its fill), each its own section. The buttons add or take
 * away `step` and stop at `min` and `max`; typing sets any number, brought within the limits on leaving the field.
 * Its `rules` check the number (`undefined` while empty; see `Field`).
 *
 * It builds on Box: every base property goes to its outlined field box and wins over its defaults, but `prefix` and
 * `suffix` (its sections hold the buttons); every `aria-*` goes to the input (an `aria-describedby` joins the hint's and
 * the error's). Its parts, each with every base property after the field box's color,
 * color style, corner, line, size and glass: `container` (the column around everything), `labelBox` (always a
 * `<label>`), `hintBox`, `errorBox`, and `decreaseButton` and `increaseButton` (each every property of a `Button`).
 *
 * @example
 * <NumberField label="Guests" name="guests" defaultValue={2} min={1} max={12} decreaseLabel="Fewer" increaseLabel="More" />
 * <NumberField label="Age" rules={[{ test: (age) => age !== undefined && age >= 16, message: "16 or older." }]} decreaseLabel="Younger" increaseLabel="Older" />
 */
export function NumberField(properties: NumberFieldProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    rules,
    validityMessages,
    value,
    defaultValue,
    onChange,
    min,
    max,
    step = 1,
    name,
    disabled,
    decreaseLabel,
    increaseLabel,
    id,
    container,
    labelBox,
    hintBox,
    errorBox,
    decreaseButton,
    increaseButton,
    ...given
  } = properties;
  // Aria attributes go to the input, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState(defaultValue === undefined ? "" : String(defaultValue));
  const text = value === undefined ? own : String(value);
  const number = text === "" ? undefined : Number(text);
  const within = (candidate: number) =>
    Number(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, candidate)).toFixed(decimals(step)));
  const set = (next: number) => {
    if (value === undefined) setOwn(String(next));
    onChange?.(next);
  };
  // From empty, plus starts one step above the minimum (or zero) and minus at it.
  const by = (direction: 1 | -1) =>
    set(within(number === undefined ? (min ?? 0) + Math.max(0, direction) * step : number + direction * step));
  const button = (direction: 1 | -1, color: "index" | "error", look: typeof base) => {
    const part = direction === 1 ? increaseButton : decreaseButton;
    const limited =
      disabled ||
      (number !== undefined && (direction === 1 ? number >= (max ?? Infinity) : number <= (min ?? -Infinity)));
    return (
      <Button
        // Transparent with no background and square corners by default (the field's own variant and corner don't pass
        // to them; a corner given to the field does).
        variant="transparent"
        background="none"
        corner="square"
        // Index by default, the error's color with an error; a color given to the field wins; on a filled field, the
        // text on its fill.
        color={color}
        size={32}
        // Following the pointer, like every control in a section of its own.
        state="index"
        square
        icon={direction === 1 ? "plus" : "minus"}
        {...(ownProperties(insidePartProperties(look, part as Record<string, unknown>), {
          "aria-label": direction === 1 ? increaseLabel : decreaseLabel,
          disabled: limited || Boolean(part?.disabled),
          onClick: () => by(direction),
          // It fills its section to the field's edge (the box sees to it), in the corner style, so the field is
          // exactly its size and a click on that edge presses it.
          className: part?.className,
        }) as object)}
      />
    );
  };
  return (
    <Field
      {...container}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      rules={rules}
      validityMessages={validityMessages}
      value={number}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(control) => {
        // Index by default, the error's color while the error list shows.
        const color = control["aria-invalid"] ? "error" : "index";
        // While it has errors, the error color over any color passed; fixed, the passed one comes back.
        const look = control["aria-invalid"] ? { ...base, color: "error" } : base;
        return (
          <Box
            field
            variant="outlined"
            color={color}
            size={32}
            state={disabled ? "disabled" : undefined}
            {...defined(look)}
            prefix={button(-1, color, look)}
            suffix={button(1, color, look)}
          >
            <input
              {...controlAria(aria, control)}
              type="number"
              inputMode="decimal"
              name={name}
              min={min}
              max={max}
              step={step}
              value={text}
              disabled={disabled}
              onChange={(event) => {
                const typed = event.target.value;
                if (value === undefined) setOwn(typed);
                onChange?.(typed === "" ? undefined : Number(typed));
              }}
              onBlur={() => {
                if (number !== undefined && within(number) !== number) set(within(number));
              }}
              className={styles.input}
            />
          </Box>
        );
      }}
    </Field>
  );
}
