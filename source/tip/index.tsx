"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { TipProperties } from "@sharadox/graphical-user-interface-web-library/tip/type";
import styles from "./index.module.scss";

/** How long the tip waits after the pointer leaves its button or bubble, so the pointer can cross between them. */
const HIDE_DELAY = 200;

/** The variants without a box: a bubble in one of them would be bare text by its button, so it is outlined. */
const BOXLESS: ReadonlySet<unknown> = new Set(["inline", "no-background"]);

/**
 * A question mark beside a label that shows a tip on hover, on keyboard focus, or on a tap (phones). The pointer
 * can move onto the tip (a bridge spans the space between them, and leaving waits a moment): it hides once the
 * pointer has left both. Escape hides it. The button is described by the tip, so screen readers hear it too. The tip sits above it, centered, by
 * default, or anywhere along each axis, in the browser's top layer (from the moment it opens until it has faded
 * out), so no ancestor that scrolls or clips can cut it, flipping to the other side when there is no room.
 *
 * It builds on Box: every base property reaches its trigger (a medium, outlined index, square button with the question
 * icon by default; always a button, active while the tip is open, still taking a press) and wins. Its part, `bubble`, takes the trigger's variant (outlined for an
 * inline or no-background trigger, as a bubble without a box would be bare text), active (a state of its own still
 * applies), and its color, color style, corner, line, size and glass, then its own.
 *
 * @example
 * <label>Identifier <Tip label="What's this?" text="Like a username…" /></label>
 */
export function Tip({ text, label, horizontal = "center", vertical = "start", bubble, ...base }: TipProperties) {
  const [open, setShown] = useState(false);
  // The pointer has left the button and the bubble: the tip hides unless it comes back in a moment.
  const [left, setLeft] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!left) return;
    const timer = setTimeout(() => {
      setShown(false);
      setLeft(false);
    }, HIDE_DELAY);
    return () => clearTimeout(timer);
  }, [left]);
  const setOpen = (next: boolean) => {
    setLeft(false);
    setShown(next);
  };
  const bubbleElement = useRef<HTMLSpanElement>(null);
  // It stays in the top layer while it fades out (the presence's longest leaving), then leaves it.
  const { present } = usePresence(open);
  useTopLayer(bubbleElement, present, { placement: { horizontal, vertical } });
  return (
    <span
      className={styles.tip}
      data-horizontal={horizontal}
      data-vertical={vertical}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setLeft(true)}
    >
      <Button
        square={base.prefix === undefined && base.suffix === undefined}
        variant="outlined"
        color="index"
        size="medium"
        icon="question"
        {...ownProperties(base, {
          "aria-label": label,
          "aria-describedby": id,
          "aria-expanded": open,
          // Pressed while its tip shows; a press still closes it.
          chosen: open,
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
        // Its button's variant, active: outlined for a button without a box (inline in running text, or with no
        // background), whose bubble would otherwise float as bare text.
        variant={base.variant === undefined || BOXLESS.has(base.variant) ? "outlined" : base.variant}
        color="index"
        size="medium"
        padding={8}
        textAlign="start"
        state="active"
        {...partProperties(base, bubble)}
        ref={bubbleElement}
        id={id}
        role="tooltip"
        popover="manual"
        {...(open && { "data-open": "" })}
        className={classNames(styles.bubble, bubble?.className)}
      >
        {text}
      </Box>
    </span>
  );
}
