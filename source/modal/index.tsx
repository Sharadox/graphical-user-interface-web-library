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
import type { ModalProperties } from "@sharadox/graphical-user-interface-web-library/modal/type";

/** The longest a leaving animation may take before the modal closes anyway (reduced motion runs none). */
const LEAVING_MILLISECONDS = 300;

/**
 * What every modal piece (a `Dialog` in the middle of the screen, a `Drawer` at an edge) is: the browser's own modal
 * dialog (focus stays inside, the page behind is inert, held still, its gutter kept with the track's look, while it is open
 * and while it leaves), named by its title, closed by Escape, its close button or a click on the backdrop. It leaves
 * the way it came: marked `data-closing` while its style sheet runs its coming animation backwards, still on top of
 * the page, then it closes (at once under reduced motion, on a timer). Its backdrop is the one every piece with a
 * backdrop shares (the style sheet's `modal.backdrop`): the page's background color's see-through tint, glassed, only
 * its alpha mirrored with its panel's while opaque (`data-opaque-transparency` on its `dialog` element: 15% becomes
 * 85%, the blur stays).
 *
 * It builds on Box: every base property reaches its panel (outlined, index and active by default, on the `background`
 * color's see-through tint with opaque transparency, its alphas mirrored (15% becomes 85%; `opaqueTransparency={false}`
 * turns it off for the panel and the backdrop), like every floating panel, a filled one in its own fill; a column) and
 * wins. What is inside
 * in index takes the panel's color. Its parts, `header` (the title and the close button) and `closeButton`
 * (transparent by default), take the panel's color (the text on its fill when filled), color style, corner, line,
 * size and glass, then their own. The piece built on it gives its own style sheet's class names (`classes`) and any
 * attributes for its `dialog` element.
 *
 * @example
 * <Modal open={open} onClose={close} title="Filters" closeLabel="Close" classes={styles} attributes={{ "data-edge": "end" }}>…</Modal>
 */
export function Modal({
  open,
  onClose,
  title,
  closeLabel,
  children,
  header,
  closeButton,
  className,
  classes,
  attributes,
  ...base
}: ModalProperties) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Leaving: closed by the parent but still on screen while its animation runs backwards.
  const [leaving, setLeaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    setLeaving(!open);
  }
  // The page behind holds still while it is open and while it leaves, its gutter kept with the track's look.
  useScrollLock(open || leaving);
  const finish = () => {
    dialog.current!.close();
    setLeaving(false);
  };
  useEffect(() => {
    const element = dialog.current!;
    if (open && !element.open) element.showModal();
    if (!leaving) return;
    // Leaving, it stays the modal it was, on top with its backdrop, while both go away as they came in.
    const timer = setTimeout(finish, LEAVING_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [open, leaving]);
  return (
    <dialog
      ref={dialog}
      className={classes.dialog}
      {...attributes}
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
          className={classNames(classes.panel, className)}
          // What is inside in index (its close button, the caller's buttons) takes the panel's color, whatever its
          // variant.
          data-index-inherits=""
        >
          <Box justify="space-between" align="start" gap={16} {...insidePartProperties(base, header)}>
            <h2 id={titleId} className={classes.title}>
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
