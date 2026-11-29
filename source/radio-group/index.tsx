"use client";
import { useId, useState } from "react";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import { RadioGroupContext } from "@sharadox/graphical-user-interface-web-library/radio-group-context";
import type { RadioGroupProperties } from "@sharadox/graphical-user-interface-web-library/radio-group/type";
import styles from "./index.module.scss";

/**
 * A group of checkboxes that become radios: one choice among them, under its label. Each `Checkbox` inside looks just
 * as it does alone, but is a native radio sharing the group's name (arrow keys move between them), wearing the
 * group's looks unless it sets its own. Controlled (`value`) or not (`defaultValue`).
 *
 * @example
 * <RadioGroup label="Contact me by" name="contact" defaultValue="email">
 *   <Checkbox value="email" label="Email" />
 *   <Checkbox value="phone" label="Phone" />
 * </RadioGroup>
 */
export function RadioGroup(properties: RadioGroupProperties) {
  const { label, children, name, value, defaultValue, onChange, disabled, error, className, ...look } = properties;
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const errorId = `${id}-error`;
  const choose = (chosen: string) => {
    if (value === undefined) setOwn(chosen);
    onChange?.(chosen);
  };
  return (
    <Box
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      {...(error !== undefined && { "aria-invalid": true, "aria-describedby": errorId })}
      direction="top-to-bottom"
      align="start"
      textAlign="start"
      gap={8}
      className={className}
    >
      <span id={`${id}-label`} className={styles.label}>
        {label}
      </span>
      <RadioGroupContext.Provider value={{ name: name ?? id, chosen: value ?? own, choose, disabled, look }}>
        {children}
      </RadioGroupContext.Provider>
      {error !== undefined && (
        <Box as="p" id={errorId} color="error" textAlign="start" className={styles.error}>
          {error}
        </Box>
      )}
    </Box>
  );
}
