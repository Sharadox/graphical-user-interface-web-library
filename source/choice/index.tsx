"use client";
import type { KeyboardEvent } from "react";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { ChoiceProperties } from "@sharadox/graphical-user-interface-web-library/choice/type";

const STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * A segmented choice: one radio button per option in a row, the chosen one active. It is one stop in the tab order
 * (the chosen option); the arrow keys move and choose, wrapping around, and Home and End jump to the ends, as a radio
 * group does.
 *
 * It builds on Box: every base property goes to the group's box (a wrapping row) and wins over its defaults. Its
 * part: `option`, every option's `Button` (transparent, index and medium by default), after the group's color, color style,
 * corner, line, size and glass; a chosen option keeps the others' variant and is active
 * (whatever state they have), and an option's own icon wins.
 *
 * @example
 * <Choice label="Size" options={[{ value: "small", label: "Small" }, …]} value={size} onChange={setSize} />
 */
export function Choice({ label, options, value, onChange, option: part, ...base }: ChoiceProperties) {
  const chosen = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const move = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? options.length - 1
          : step === undefined
            ? undefined
            : (chosen + step + options.length) % options.length;
    if (next === undefined) return;
    event.preventDefault();
    onChange(options[next]!.value);
    (event.currentTarget as HTMLElement)
      .closest('[role="radiogroup"]')!
      .querySelectorAll<HTMLElement>('[role="radio"]')
      [next]!.focus();
  };
  const button: object = insidePartProperties(base, part as Record<string, unknown>);
  return (
    <Box gap={4} wrap="wrap" {...defined(base)} role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <Button
          key={option.value}
          variant="transparent"
          color="index"
          size="medium"
          {...ownProperties(button, {
            // The chosen option keeps the others' variant and shows the active state, still taking clicks.
            chosen: option.value === value,
            ...(option.icon && { icon: option.icon }),
            role: "radio",
            "aria-checked": option.value === value,
            tabIndex: index === chosen ? 0 : -1,
            onClick: () => onChange(option.value),
            onKeyDown: move,
          })}
        >
          {option.label}
        </Button>
      ))}
    </Box>
  );
}
