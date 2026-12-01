"use client";
import { useContext, useEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";
import { responsiveMap } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { BoxLook } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonGroupProperties } from "@sharadox/graphical-user-interface-web-library/button-group/type";
import styles from "./index.module.scss";

/** What a toolbar's keyboard moves among. */
const FOCUSABLE = "button, a[href], input, select, textarea, [tabindex]";

/** What marks a toolbar's tab stop. */
const STOP = "data-toolbar-stop";

/** A toolbar's own items: what can take the focus inside it and not inside a toolbar nested in it. */
function items(toolbar: HTMLElement): HTMLElement[] {
  return [...toolbar.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (item) => !item.matches(":disabled") && item.closest('[role="toolbar"]') === toolbar,
  );
}

/** Makes one item the toolbar's tab stop (`stop`, else the one marked, else the first) and takes the others out. */
function rove(all: HTMLElement[], stop = all.find((item) => item.hasAttribute(STOP)) ?? all[0]) {
  for (const item of all) {
    item.tabIndex = item === stop ? 0 : -1;
    item.toggleAttribute(STOP, item === stop);
  }
}

/**
 * Buttons joined into one piece: side by side (or stacked, `orientation`, per breakpoint too), the corners between
 * them square and the outer ones the corner style's, their borders collapsed into one line between each two (a button
 * without a border, a filled one, is parted by a straight line in its separator color, inside its edge, so it adds no
 * size); the one hovered or focused shows whole over its neighbors. A `toolbar` is one stop in the tab order, the arrow
 * keys (across or down, following the reading direction) moving among its buttons and wrapping around, Home and End
 * jumping to the ends; otherwise it is a group (a segmented row) whose buttons are each a tab stop. Inline buttons
 * (`variant="inline"`) are never joined: each keeps its corners, no line parts them, and the group keeps the normal
 * gap between elements (or the `gap` passed).
 *
 * Its look (variant, background, background color, color, color style, corner, line, size) goes to every button inside
 * as its default (over a `ButtonDefault` around it), and what a button passes wins; the group itself draws nothing. It
 * builds on Box: its layout and every other base property go to the group (a row stretching its buttons to one height,
 * no gap, by default).
 *
 * @example
 * <ButtonGroup label="Text Formatting" toolbar variant="outlined">
 *   <Button square icon="pencil" aria-label="Edit" /><Button square icon="copy" aria-label="Copy" />
 * </ButtonGroup>
 * <ButtonGroup label="View" orientation={{ base: "vertical", 640: "horizontal" }}>…</ButtonGroup>
 * <ButtonGroup label="Links" variant="inline">…</ButtonGroup> // apart, the normal gap between them
 */
export function ButtonGroup(properties: ButtonGroupProperties) {
  const {
    label,
    toolbar = false,
    orientation = "horizontal",
    variant,
    background,
    backgroundColor,
    className,
    children,
    ...base
  } = properties;
  const around = useContext(ButtonDefault);
  const look: BoxLook = defined({
    variant,
    background,
    backgroundColor,
    color: base.color,
    colorStyle: base.colorStyle,
    corner: base.corner,
    line: base.line,
    size: base.size,
  });
  const group = useRef<HTMLElement>(null);
  // The toolbar's one tab stop: the item last focused (marked), the first at first or once it is gone.
  useEffect(() => {
    if (toolbar) rove(items(group.current!));
  });
  const focus = (event: FocusEvent<HTMLElement>) => {
    const all = items(event.currentTarget);
    if (all.includes(event.target as HTMLElement)) rove(all, event.target as HTMLElement);
  };
  const move = (event: KeyboardEvent<HTMLElement>) => {
    const all = items(event.currentTarget);
    const index = all.indexOf(event.target as HTMLElement);
    if (index === -1) return;
    const [backward, forward] =
      getComputedStyle(event.currentTarget).direction === "rtl"
        ? ["ArrowRight", "ArrowLeft"]
        : ["ArrowLeft", "ArrowRight"];
    const steps: Record<string, number> = {
      [forward]: index + 1,
      ArrowDown: index + 1,
      [backward]: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: all.length - 1,
    };
    const next = steps[event.key];
    if (next === undefined) return;
    event.preventDefault();
    all[(next + all.length) % all.length]!.focus();
  };
  return (
    <ButtonDefault.Provider value={{ ...around, ...look }}>
      <Box
        direction={responsiveMap(orientation, (each) => (each === "vertical" ? "top-to-bottom" : "left-to-right"))}
        align="stretch"
        {...defined(base)}
        {...ownProperties(base, {
          role: toolbar ? "toolbar" : "group",
          "aria-label": label,
          // A toolbar says its orientation when it is one for every width.
          ...(toolbar && {
            onKeyDown: move,
            onFocus: focus,
            ...(typeof orientation === "string" && { "aria-orientation": orientation }),
          }),
        })}
        ref={group}
        data-button-group=""
        className={classNames(styles.group, className)}
      >
        {children}
      </Box>
    </ButtonDefault.Provider>
  );
}
