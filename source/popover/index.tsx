"use client";
import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { focusableElements } from "@sharadox/graphical-user-interface-web-library/focusable";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type {
  PopoverProperties,
  PopoverTriggerAttributes,
} from "@sharadox/graphical-user-interface-web-library/popover/type";
import styles from "./index.module.scss";

/**
 * A panel anchored to any trigger (a button, a link, an avatar…): anything in it, in the browser's top layer, so no
 * ancestor that scrolls or clips can cut it, anywhere around its trigger (`horizontal`, `vertical`; below, its start
 * edge on the trigger's, by default), flipping to the other side when there is no room. The base other floating panels
 * build on.
 *
 * A press on its trigger opens it (or closes it); it can also be `open` by the caller's decision (`onOpenChange` asks
 * for each change). Opening moves the focus in: to what is marked `data-autofocus`, else the first thing the keyboard
 * reaches, else the panel itself. Escape closes it and gives the focus back to its trigger, as does `close`, handed to
 * a function as its content; a press outside closes it and leaves the focus where the press put it. Its trigger says it
 * opens a dialog (`aria-haspopup`), whether it is open (`aria-expanded`) and, while it is, which (`aria-controls`), and
 * looks pressed while it is (`chosen`: a `Button`'s active look, still taking presses, like a select's button while
 * its list is; a state or chosen of its own wins); the
 * panel (a non-modal `dialog`) is named by its trigger unless given a name of its own. Non-modal by default, the focus
 * leaving the trigger and the panel closes it; `modal` keeps the focus inside instead (Tab goes around it).
 *
 * It builds on Box: every base property reaches its panel (outlined, index, active, padded 16, a column 8 apart, on the
 * `background` color's see-through tint with opaque transparency, its alphas mirrored (15% becomes 85%;
 * `opaqueTransparency={false}` turns it off), like every floating panel, a filled one in its own fill; an inline one,
 * which would float as bare text, outlined) and wins. It comes and goes like every floating panel (a fade and a small move,
 * none under reduced motion).
 *
 * @example
 * <Popover trigger={(attributes) => <Button {...attributes}>Share</Button>}>
 *   {({ close }) => <><CopyButton value={address} label="Copy" copiedLabel="Copied" /><Button onClick={close}>Done</Button></>}
 * </Popover>
 */
export function Popover({
  trigger,
  children,
  open: given,
  defaultOpen = false,
  onOpenChange,
  modal = false,
  horizontal = "aligned",
  vertical = "end",
  ...base
}: PopoverProperties) {
  const [own, setOwn] = useState(defaultOpen);
  const open = given ?? own;
  const id = useId();
  const triggerId = `${id}-trigger`;
  const panelId = `${id}-panel`;
  const root = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLElement>(null);
  const { present, leaving, onAnimationEnd } = usePresence(open);
  useTopLayer(panel, present, { placement: { horizontal, vertical } });
  const setOpen = (next: boolean) => {
    if (given === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  // Closed from inside (Escape, its content's `close`), the focus goes back to the trigger.
  const close = () => {
    setOpen(false);
    document.getElementById(triggerId)!.focus();
  };
  // Opening moves the focus in (not a panel open from the start: nothing asked for it).
  const wasOpen = useRef(open);
  useEffect(() => {
    const opening = open && !wasOpen.current;
    wasOpen.current = open;
    if (!opening) return;
    const element = panel.current!;
    const target = element.querySelector<HTMLElement>("[data-autofocus]") ?? focusableElements(element)[0] ?? element;
    target.focus();
  }, [open]);
  // Open, a press anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  });

  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab" || !modal) return;
    // Modal: the focus goes around the panel.
    const element = event.currentTarget;
    const all = focusableElements(element);
    const first = all[0];
    const last = all.at(-1);
    const active = document.activeElement;
    if (!first) event.preventDefault();
    else if (event.shiftKey && (active === first || active === element)) {
      event.preventDefault();
      last!.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const attributes: PopoverTriggerAttributes = {
    id: triggerId,
    "aria-haspopup": "dialog",
    "aria-expanded": open,
    ...(open && { "aria-controls": panelId }),
    // Pressed while open, like a select's button while its list is (a `Button`'s chosen look: it still takes clicks).
    ...(open && { chosen: true }),
    onClick: () => setOpen(!open),
    onKeyDown: (event) => {
      if (event.key === "Escape" && open) close();
    },
  };
  const element = trigger as ReactElement<Record<string, unknown>>;
  // Given as an element, its own state (or chosen) wins, and a plain element (not a piece) takes none.
  const { chosen, ...plain } = attributes;
  const shownTrigger =
    typeof trigger === "function"
      ? trigger(attributes)
      : cloneElement(element, {
          ...ownProperties(element.props, plain),
          ...(typeof element.type !== "string" &&
            element.props.state === undefined &&
            element.props.chosen === undefined &&
            chosen && { chosen }),
        });
  // Its trigger's variant would be the caller's to say; its own is outlined, and an inline one floats outlined.
  const look = { ...base, variant: floatingVariant(base) ?? "outlined" };
  const named = base["aria-label"] !== undefined || base["aria-labelledby"] !== undefined;
  return (
    <span
      ref={root}
      className={styles.anchor}
      data-horizontal={horizontal}
      data-vertical={vertical}
      // Non-modal, the focus leaving the trigger and the panel for something else on the page closes it.
      onBlur={(event: FocusEvent<HTMLElement>) => {
        const next = event.relatedTarget as Node | null;
        if (!modal && open && next && !root.current!.contains(next)) setOpen(false);
      }}
    >
      {shownTrigger}
      {present && (
        <Box
          color="index"
          state="active"
          direction="top-to-bottom"
          align="stretch"
          textAlign="start"
          gap={8}
          padding={16}
          opaqueTransparency
          role="dialog"
          {...(!named && { "aria-labelledby": triggerId })}
          {...ownProperties(look, {
            id: panelId,
            popover: "manual",
            tabIndex: -1,
            ...(modal && { "aria-modal": true }),
            ...(leaving && { "data-leaving": "" }),
            onAnimationEnd,
            onKeyDown: keyDown,
            className: classNames(styles.panel, base.className),
          })}
          // A background color passed tints it, unless it is filled: then it fills in its own color.
          backgroundColor={floatingBackgroundColor(look)}
          ref={panel}
        >
          {typeof children === "function" ? children({ close }) : children}
        </Box>
      )}
    </span>
  );
}
