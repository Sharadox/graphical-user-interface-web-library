"use client";
import { useId, useState } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { CheckboxProperties } from "@sharadox/graphical-user-interface-web-library/checkbox/type";
import { RadioGroupContext } from "@sharadox/graphical-user-interface-web-library/radio-group-context";
import type { RadioGroupProperties } from "@sharadox/graphical-user-interface-web-library/radio-group/type";
import styles from "./index.module.scss";

/**
 * A group of checkboxes that become radios: one choice among them, under its label. Each `Checkbox` inside looks just
 * as it does alone, but is a native radio sharing the group's name (arrow keys move between them), wearing the
 * group's color, color style, corner, line, size and glass, then its `checkbox` part's, unless it sets its own.
 * Controlled (`value`) or not (`defaultValue`).
 *
 * Pressing the chosen radio again unchecks it, leaving none chosen: a click on it or its words, or Space while it has
 * the focus (Space presses a radio). `onChange` is then told `null`, and a controlled group shows none with
 * `value={null}`. The arrow keys move the choice as native radios do, never leaving none.
 *
 * It builds on Box: every base property goes to the group's box (a column) and wins over its defaults. Its parts,
 * each with every base property after the group's look: `labelBox`, `errorBox`, and `checkbox` (every checkbox's
 * properties).
 *
 * @example
 * <RadioGroup label="Contact me by" name="contact" defaultValue="email">
 *   <Checkbox value="email" label="Email" />
 *   <Checkbox value="phone" label="Phone" />
 * </RadioGroup>
 */
export function RadioGroup(properties: RadioGroupProperties) {
  const {
    label,
    children,
    name,
    value,
    defaultValue,
    onChange,
    disabled,
    error,
    labelBox,
    errorBox,
    checkbox,
    ...base
  } = properties;
  const id = useId();
  const [own, setOwn] = useState<string | null>(defaultValue ?? null);
  const errorId = `${id}-error`;
  const choose = (chosen: string | null) => {
    if (value === undefined) setOwn(chosen);
    onChange?.(chosen);
  };
  const look = insidePartProperties(base, checkbox as Record<string, unknown>) as Partial<CheckboxProperties>;
  const describedBy = [base["aria-describedby"], error !== undefined && errorId].filter(Boolean).join(" ");
  return (
    <Box
      direction="top-to-bottom"
      align="start"
      textAlign="start"
      gap={8}
      {...defined(base)}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      {...(describedBy && { "aria-describedby": describedBy })}
      {...(error !== undefined && { "aria-invalid": true })}
    >
      <Box
        as="span"
        {...insidePartProperties(base, labelBox)}
        id={`${id}-label`}
        className={classNames(styles.label, labelBox?.className)}
      >
        {label}
      </Box>
      <RadioGroupContext.Provider
        value={{ name: name ?? id, chosen: value === undefined ? own : value, choose, disabled, look }}
      >
        {children}
      </RadioGroupContext.Provider>
      {error !== undefined && (
        <Box
          as="p"
          color="error"
          textAlign="start"
          {...partProperties({ ...base, color: undefined }, errorBox)}
          id={errorId}
          className={classNames(styles.error, errorBox?.className)}
        >
          {error}
        </Box>
      )}
    </Box>
  );
}
