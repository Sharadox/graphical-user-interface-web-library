"use client";
import { useEffect, useId, useRef, useState } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import {
  Box,
  defined,
  insidePartProperties,
  lookAttributes,
  ownProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { floatingBackgroundColor } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { useScrollLock } from "@sharadox/graphical-user-interface-web-library/scroll-lock";
import type { DialogProperties } from "@sharadox/graphical-user-interface-web-library/dialog/type";
import styles from "./index.module.scss";

/** The longest a leaving animation may take before the dialog closes anyway (reduced motion runs none). */
const LEAVING_MILLISECONDS = 300;

/**
 * A pop-up in the middle of the screen (the browser's own modal dialog: focus stays inside, the page behind is
 * inert, held still with its scrollbar's room kept, while it is open and while it leaves), named by its title, closed by
 * Escape, its close button or a click on the backdrop. Its backdrop is the navigation bar's background (the
 * `background` color's see-through tint, its alpha mirrored with its panel's while opaque, glassed). It leaves the way it came: the panel and its backdrop fade away
 * backwards, still on top of the page, before it closes; only the panel fades (the dialog around it rises, never
 * see-through), so its glass keeps blurring the page behind all the way.
 *
 * It builds on Box: every base property reaches its panel (outlined, index and active by default, on the `background`
 * color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off) like every floating panel (a filled one in its own fill), glassed like any box; a column)
 * and wins. What is inside in index (every piece's default color: the close button, the caller's buttons) takes the
 * panel's color, whatever its variant; an index panel's running text is middleground (its title stays as it is). Its
 * parts, `header` (the
 * row holding the title and the close button) and `closeButton` (transparent by default), take the panel's color (on a
 * filled panel, the text on its fill: `inherit`), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <Dialog open={asking} onClose={() => setAsking(false)} title="Check Your Email" closeLabel="Close">…</Dialog>
 */
export function Dialog({
  open,
  onClose,
  title,
  closeLabel,
  children,
  header,
  closeButton,
  className,
  ...base
}: DialogProperties) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Leaving: closed by the parent but still on screen while its animation runs backwards.
  const [leaving, setLeaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    setLeaving(!open);
  }
  // The page behind holds still while it is open and while it leaves, its scrollbar's room kept.
  useScrollLock(open || leaving);
  const finish = () => {
    dialog.current!.close();
    setLeaving(false);
  };
  useEffect(() => {
    const element = dialog.current!;
    if (open && !element.open) element.showModal();
    if (!leaving) return;
    // Leaving, it stays the modal it was, on top with its backdrop, while both fade away as they came in.
    const timer = setTimeout(finish, LEAVING_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [open, leaving]);
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      {...lookAttributes({ colorStyle: base.colorStyle, corner: base.corner })}
      // Its backdrop's see-through alpha mirrored with its panel's (opaque transparency, on by default).
      {...((base.opaqueTransparency ?? true) && { "data-opaque-transparency": "" })}
      aria-labelledby={titleId}
      data-closing={leaving ? "" : undefined}
      onAnimationEnd={(event) => {
        if (event.target === dialog.current && leaving) finish();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {(open || leaving) && (
        <Box
          variant="outlined"
          color="index"
          state="active"
          direction="top-to-bottom"
          align="stretch"
          textAlign="start"
          gap={16}
          padding={24}
          opaqueTransparency
          {...defined(base)}
          // A background color passed tints it, unless it is filled: then its fill is its own color's, in its color
          // style (never the background color's, black on a dark style).
          backgroundColor={floatingBackgroundColor({
            variant: base.variant ?? "outlined",
            color: base.color,
            backgroundColor: base.backgroundColor,
          })}
          className={classNames(styles.panel, className)}
          // What is inside in index (its close button, the caller's buttons) takes the panel's color, whatever its
          // variant.
          data-index-inherits=""
        >
          <Box justify="space-between" align="start" gap={16} {...insidePartProperties(base, header)}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            <Button
              square
              icon="close"
              {...ownProperties(insidePartProperties(base, { variant: "transparent", ...defined(closeButton ?? {}) }), {
                "aria-label": closeLabel,
                onClick: onClose,
              })}
            />
          </Box>
          {children}
        </Box>
      )}
    </dialog>
  );
}
