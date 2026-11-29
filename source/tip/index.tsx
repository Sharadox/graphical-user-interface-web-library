"use client";
import { useId, useState, type KeyboardEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { TipProperties } from "@sharadox/graphical-user-interface-web-library/tip/type";
import styles from "./index.module.scss";

/**
 * A question mark beside a label that shows a tip on hover, on keyboard focus, or on a tap (phones). Escape
 * hides it. The button is described by the tip, so screen readers hear it too. The tip sits above it, centered, by
 * default, or anywhere along each axis.
 *
 * It builds on Box: every base property reaches its trigger (a medium, transparent, square button with the question
 * icon by default; always a button) and wins. Its part, `bubble`, takes the trigger's variant in the pressed look
 * (`state="active"`) and its color, color style, corner, line, size and glass, then its own.
 *
 * @example
 * <label>Identifier <Tip label="What's this?" text="Like a username…" /></label>
 */
export function Tip({ text, label, horizontal = "center", vertical = "start", bubble, ...base }: TipProperties) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className={styles.tip}
      data-horizontal={horizontal}
      data-vertical={vertical}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Button
        square={base.prefix === undefined && base.suffix === undefined}
        variant="transparent"
        color="index"
        size="medium"
        icon="question"
        {...ownProperties(base, {
          "aria-label": label,
          "aria-describedby": id,
          "aria-expanded": open,
          onClick: () => setOpen(!open),
          onFocus: () => setOpen(true),
          onBlur: () => setOpen(false),
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
          },
        })}
      />
      <Box
        as="span"
        // Its button's variant in the pressed look: outlined and transparent take their tint (as glass), filled stays.
        variant={base.variant ?? "transparent"}
        color="foreground"
        size="medium"
        padding={8}
        textAlign="start"
        state="active"
        {...partProperties(base, bubble)}
        id={id}
        role="tooltip"
        {...(open && { "data-open": "" })}
        className={classNames(styles.bubble, bubble?.className)}
      >
        {text}
      </Box>
    </span>
  );
}
