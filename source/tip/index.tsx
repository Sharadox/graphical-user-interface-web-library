"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { focusedByPointer } from "@sharadox/graphical-user-interface-web-library/focus-source";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { TipProperties } from "@sharadox/graphical-user-interface-web-library/tip/type";
import styles from "./index.module.scss";

/** How long the tip waits after the pointer leaves its button or bubble, so the pointer can cross between them. */
const HIDE_DELAY = 200;

/**
 * A question mark beside a label that shows a tip on hover, on keyboard focus, or on one tap (phones: a finger
 * doesn't hover, and a press's focus leaves it to the press). The pointer can move onto the tip (a bridge spans the
 * space between them, and leaving waits a moment): it hides once the pointer has left both. Another press, a press
 * anywhere else on the page and Escape hide it. The button is described by the tip, so screen readers hear it too. The tip sits above it, centered, by
 * default, or anywhere along each axis, in the browser's top layer (from the moment it opens until it has faded
 * out), so no ancestor that scrolls or clips can cut it, flipping to the other side when there is no room.
 *
 * It builds on Box: every base property reaches its trigger (a small, outlined index, square button with the question
 * icon by default; always a button, active while the tip is open, still taking a press) and wins. Its part, `bubble`, takes the trigger's variant (outlined for an
 * inline trigger or a transparent one with no background, as a bubble without a box would be bare text), active on the
 * `background` color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off) like every floating panel (a filled one in its own fill; a state, background or
 * background color of its own still applies), and its color, color style,
 * corner, line, size and glass, then its own.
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
  const tip = useRef<HTMLSpanElement>(null);
  // Open, a press anywhere else on the page (a tap beside it, on a phone) or Escape, wherever the focus is, closes it.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!tip.current!.contains(event.target as Node)) setShown(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShown(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  // It stays in the top layer while it fades out (the presence's longest leaving), then leaves it.
  const { present } = usePresence(open);
  useTopLayer(bubbleElement, present, { placement: { horizontal, vertical } });
  // Only a pointer that hovers (a mouse, a pen) opens it on the way in and closes it on the way out: a finger's tap
  // comes and goes at once, and its press opens it.
  const hovers = (event: ReactPointerEvent) => event.pointerType !== "touch";
  const bubbleLook = { variant: floatingVariant(base) ?? "outlined", ...partProperties(base, bubble) };
  return (
    <span
      ref={tip}
      className={styles.tip}
      data-horizontal={horizontal}
      data-vertical={vertical}
      onPointerEnter={(event) => hovers(event) && setOpen(true)}
      onPointerLeave={(event) => hovers(event) && setLeft(true)}
    >
      <Button
        square={base.prefix === undefined && base.suffix === undefined}
        variant="outlined"
        color="index"
        size="small"
        icon="question"
        {...ownProperties(base, {
          "aria-label": label,
          "aria-describedby": id,
          "aria-expanded": open,
          // Pressed while its tip shows; a press still closes it.
          chosen: open,
          onClick: () => setOpen(!open),
          // Focus opens it from the keyboard; a press's focus leaves it to the press (a click right after it toggles).
          onFocus: () => !focusedByPointer() && setOpen(true),
          onBlur: () => setOpen(false),
          onKeyDown: (event: ReactKeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
          },
        })}
      />
      <Box
        as="span"
        // Its button's variant, active on the background color's tint: outlined for a button without a box (inline in
        // running text, or transparent with no background), whose bubble would otherwise float as bare text.
        color="index"
        size="small"
        padding={8}
        textAlign="start"
        state="active"
        opaqueTransparency
        {...bubbleLook}
        // A background color passed tints it, unless it is filled: then its fill is its own color's.
        backgroundColor={floatingBackgroundColor(bubbleLook)}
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
