"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import {
  Box,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { Separator } from "@sharadox/graphical-user-interface-web-library/separator";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { TopLayerPlacement } from "@sharadox/graphical-user-interface-web-library/top-layer-position/type";
import type { MenuEntry, MenuProperties } from "@sharadox/graphical-user-interface-web-library/menu/type";
import styles from "./index.module.scss";

/** What a menu's items are, whatever their kind. */
const ITEM = "[role^='menuitem']";
/** How long typed letters keep adding up to one word. */
const TYPEAHEAD_DELAY = 500;
/** A submenu sits beside its item, toward the end, where CSS anchor positioning is missing. */
const SUBMENU_PLACEMENT: TopLayerPlacement = { horizontal: "end", vertical: "center" };

/** The items of a menu itself, not those of its submenus. */
const ownItems = (menu: HTMLElement) =>
  [...menu.querySelectorAll<HTMLElement>(ITEM)].filter((each) => each.closest("[role='menu']") === menu);

/** Whether an element reads right to left (the nearest `dir` says). */
const rightToLeft = (element: Element) => element.closest("[dir]")?.getAttribute("dir") === "rtl";

/** What every level of a menu shares: its looks, its link component, and closing the whole menu. */
interface Shared {
  panel: PartProperties;
  item: PartProperties | undefined;
  groupLabel: PartProperties | undefined;
  separator: PartProperties | undefined;
  link: MenuProperties["link"];
  placement: TopLayerPlacement;
  closeAll: (returnFocus: boolean) => void;
}

interface MenuPanelProperties {
  entries: readonly MenuEntry[];
  open: boolean;
  /** The item the focus goes to as it opens. */
  focus: "first" | "last";
  id: string;
  labelledBy: string;
  depth: number;
  /** Closes this level, the focus going back to what opened it. */
  onBack: () => void;
  shared: Shared;
}

/** One level of a menu: its box in the top layer, its items, and the keyboard among them. */
function MenuPanel({ entries, open, focus, id, labelledBy, depth, onBack, shared }: MenuPanelProperties) {
  const panel = useRef<HTMLUListElement>(null);
  const { present, leaving, onAnimationEnd } = usePresence(open);
  useTopLayer(panel, present, { placement: depth === 0 ? shared.placement : SUBMENU_PLACEMENT });
  // The key of the item whose submenu is open; none once this level closes.
  const [sub, setSub] = useState<string | null>(null);
  if (!open && sub !== null) setSub(null);
  const typed = useRef<{ text: string; timer?: ReturnType<typeof setTimeout> }>({ text: "" });
  useEffect(() => {
    if (!open) return;
    const all = ownItems(panel.current!);
    all[focus === "first" ? 0 : all.length - 1]!.focus();
  }, [open, focus]);
  if (!present) return null;

  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    const menu = event.currentTarget;
    const target = event.target as HTMLElement;
    // A submenu's keys bubble through this one: each level handles only its own.
    if (target.closest("[role='menu']") !== menu) return;
    const { key } = event;
    const all = ownItems(menu);
    const index = all.indexOf(target);
    const backward = rightToLeft(menu) ? "ArrowRight" : "ArrowLeft";
    const forward = rightToLeft(menu) ? "ArrowLeft" : "ArrowRight";
    const moves: Record<string, number> = {
      ArrowDown: (index + 1) % all.length,
      ArrowUp: (index - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    };
    if (key in moves) {
      event.preventDefault();
      all[moves[key]!]!.focus();
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      target.click();
    } else if (key === forward) {
      if (target.getAttribute("aria-expanded") !== "false") return;
      event.preventDefault();
      target.click();
    } else if (key === "Escape" || (key === backward && depth > 0)) {
      event.preventDefault();
      onBack();
    } else if (key === "Tab") shared.closeAll(false);
    else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typeahead: the next item starting with the letters typed; one letter again and again goes through them.
      const state = typed.current;
      clearTimeout(state.timer);
      state.text += key.toLowerCase();
      state.timer = setTimeout(() => (state.text = ""), TYPEAHEAD_DELAY);
      const repeated = [...state.text].every((letter) => letter === state.text[0]);
      const search = repeated ? state.text[0]! : state.text;
      const from = repeated ? index + 1 : index;
      for (let step = 0; step < all.length; step++) {
        const candidate = all[(from + step) % all.length]!;
        if (candidate.textContent!.trim().toLowerCase().startsWith(search)) {
          candidate.focus();
          break;
        }
      }
    }
  };

  const draw = (list: readonly MenuEntry[], path: string) =>
    list.map((entry, index) => {
      const key = `${path}${index}`;
      if (entry.type === "separator") {
        const look = insidePartProperties(shared.panel, shared.separator);
        return <Separator key={key} as="li" {...look} data-part="separator" />;
      }
      if (entry.type === "group") {
        const look = insidePartProperties(shared.panel, shared.groupLabel);
        const labelId = `${id}-${key}-label`;
        return (
          <li key={key} role="none" className={styles.entry}>
            <Box
              as="span"
              justify="start"
              textAlign="start"
              {...look}
              id={labelId}
              aria-hidden="true"
              data-part="group-label"
              className={classNames(styles.groupLabel, look.className)}
            >
              {entry.label}
            </Box>
            <ul role="group" aria-labelledby={labelId} className={styles.group}>
              {draw(entry.items, `${key}-`)}
            </ul>
          </li>
        );
      }
      const look = {
        ...insidePartProperties(shared.panel, shared.item),
        ...(entry.destructive && { color: "error" }),
      };
      const itemId = `${id}-${key}`;
      const submenu = entry.items !== undefined;
      const checkable = entry.checked !== undefined;
      const subOpen = sub === key;
      return (
        <li key={key} role="none" className={styles.entry}>
          <Button
            variant="transparent"
            color="index"
            justify="start"
            textAlign="start"
            {...ownProperties(look, {
              id: itemId,
              role: checkable ? "menuitemcheckbox" : "menuitem",
              tabIndex: -1,
              icon: entry.icon ?? look.icon,
              // A disabled link is still an item of the menu: a button that does nothing.
              ...(entry.href !== undefined && !entry.disabled && { href: entry.href, link: shared.link }),
              ...(entry.disabled && { state: "disabled" as const }),
              ...(checkable && { chosen: entry.checked, "aria-checked": entry.checked }),
              ...(submenu && { "aria-haspopup": "menu", "aria-expanded": subOpen }),
              ...(subOpen && { "aria-controls": `${itemId}-menu` }),
              onPointerMove: (event: PointerEvent<HTMLElement>) => event.currentTarget.focus(),
              onClick: () => {
                if (submenu) setSub(subOpen ? null : key);
                else if (checkable) entry.onCheckedChange?.(!entry.checked);
                else {
                  entry.onSelect?.();
                  shared.closeAll(true);
                }
              },
              className: classNames(styles.item, look.className),
            })}
          >
            {entry.label}
            {entry.checked && <Icon name="check" className={styles.end} />}
            {submenu && <Icon name="chevron-end" className={styles.end} />}
          </Button>
          {submenu && (
            <MenuPanel
              entries={entry.items!}
              open={subOpen}
              focus="first"
              id={`${itemId}-menu`}
              labelledBy={itemId}
              depth={depth + 1}
              onBack={() => {
                setSub(null);
                document.getElementById(itemId)!.focus();
              }}
              shared={shared}
            />
          )}
        </li>
      );
    });

  return (
    <Box
      as="ul"
      color="index"
      size="medium"
      state="active"
      direction="top-to-bottom"
      align="stretch"
      padding={4}
      gap={4}
      opaqueTransparency
      {...ownProperties(shared.panel, {
        id,
        role: "menu",
        popover: "manual",
        "aria-labelledby": labelledBy,
        ...(leaving && { "data-leaving": "" }),
        onAnimationEnd,
        className: classNames(styles.panel, depth > 0 && styles.submenu, shared.panel.className),
      })}
      // A background color passed tints it, unless it is filled: then it fills in its own color.
      backgroundColor={floatingBackgroundColor(shared.panel)}
      // The caller's key handler first, then the menu's, unless the caller prevented the key's default.
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        (shared.panel.onKeyDown as ((event: KeyboardEvent<HTMLElement>) => void) | undefined)?.(event);
        if (!event.defaultPrevented) keyDown(event);
      }}
      ref={panel}
    >
      {draw(entries, "")}
    </Box>
  );
}

/**
 * A menu button (the WAI-ARIA menu button pattern): a button that opens a menu of actions, links, separators, labelled
 * groups, checkable items (`menuitemcheckbox`, active and checked while on), disabled items (reached, doing nothing),
 * destructive ones (in the error color) and submenus, each with an optional icon. The menu floats in the browser's top
 * layer, anywhere around its button (`horizontal`, `vertical`; below, its start edge on the button's, by default),
 * flipping where there is no room; a submenu beside its item, toward the end, its item ending in a chevron toward the
 * end (`chevron-end`, following the reading direction).
 *
 * The keyboard: Enter, Space or the down arrow on the button open it on its first item, the up arrow on its last; in
 * it, the arrows move (wrapping), Home and End jump, letters go to the next item starting with them, Enter and Space
 * press, the arrow toward the end opens a submenu and the one back closes it, Escape closes (the focus going back to
 * what opened it), Tab closes and goes on. A press outside closes it. Pressing an action or a link closes it and gives
 * the focus back to its button; a checkable item keeps it open.
 *
 * It builds on Box: every base property reaches its button (outlined, index, with a chevron after its content unless
 * square; active while open) and wins. Its parts take the button's color, color style, corner, line, size and glass,
 * then their own: `panel` (the menu and every submenu: the button's variant, outlined for an inline one, active, on
 * the `background` color's tint with opaque transparency, its alphas mirrored, like every floating panel), `item` (transparent buttons or links; on a filled menu,
 * the text on its fill), `groupLabel` and `separator`.
 *
 * @example
 * <Menu items={[{ label: "Edit", icon: "pencil", onSelect: edit }, { type: "separator" }, { label: "Delete", destructive: true, onSelect: remove }]}>Actions</Menu>
 */
export function Menu(properties: MenuProperties) {
  const {
    items,
    horizontal = "aligned",
    vertical = "end",
    onOpenChange,
    link,
    panel,
    item,
    groupLabel,
    separator,
    children,
    ...base
  } = properties;
  const [open, setShown] = useState(false);
  const [focus, setFocus] = useState<"first" | "last">("first");
  const id = useId();
  const buttonId = `${id}-button`;
  const menuId = `${id}-menu`;
  const root = useRef<HTMLSpanElement>(null);
  const setOpen = (next: boolean, at: "first" | "last" = "first") => {
    setFocus(at);
    setShown(next);
    onOpenChange?.(next);
  };
  const closeAll = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) document.getElementById(buttonId)!.focus();
  };
  useEffect(() => {
    if (!open) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  });
  // Its button's variant (outlined for one without a box), active on the background color's tint.
  const panelLook = { variant: floatingVariant(base) ?? "outlined", ...partProperties(base, panel) };
  const shared: Shared = {
    panel: panelLook,
    item,
    groupLabel,
    separator,
    link,
    placement: { horizontal, vertical },
    closeAll,
  };
  return (
    <span ref={root} className={styles.anchor} data-horizontal={horizontal} data-vertical={vertical}>
      <Button
        variant="outlined"
        color="index"
        {...ownProperties(base, {
          id: buttonId,
          "aria-haspopup": "menu",
          "aria-expanded": open,
          ...(open && { "aria-controls": menuId }),
          // Pressed while its menu is open; a press still closes it.
          chosen: open,
          onClick: () => setOpen(!open),
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            setOpen(true, event.key === "ArrowDown" ? "first" : "last");
          },
        })}
      >
        {children}
        {!base.square && <Icon name="chevron-down" className={classNames(styles.chevron, open && styles.open)} />}
      </Button>
      <MenuPanel
        entries={items}
        open={open}
        focus={focus}
        id={menuId}
        labelledBy={buttonId}
        depth={0}
        onBack={() => closeAll(true)}
        shared={shared}
      />
    </span>
  );
}
