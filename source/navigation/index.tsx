"use client";
import { useEffect, useId, useLayoutEffect, useRef, type RefObject } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { useMenu } from "@sharadox/menu-web-library/use-menu";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import {
  Box,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";
import { Wrapper } from "@sharadox/graphical-user-interface-web-library/wrapper";
import type { NavigationProperties } from "@sharadox/graphical-user-interface-web-library/navigation/type";
import styles from "./index.module.scss";

/**
 * While the phone menu holds the page still (its scrollbar hidden), the room the scrollbar took stays, so nothing
 * behind the menu moves sideways: measured before the page is held (a layout effect runs before the menu's own), given
 * back after it is let go (an effect cleans up after the menu's own). A page whose scrollbar takes no room (none, or
 * one drawn over it) or that keeps its gutter itself is left as it is.
 */
function useKeptScrollbar(open: boolean): void {
  const kept = useRef(false);
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const gutter = getComputedStyle(root).getPropertyValue("scrollbar-gutter");
    if (innerWidth <= root.clientWidth || (gutter !== "" && gutter !== "auto")) return;
    root.style.setProperty("scrollbar-gutter", "stable");
    kept.current = true;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    return () => {
      if (!kept.current) return;
      kept.current = false;
      document.documentElement.style.removeProperty("scrollbar-gutter");
    };
  }, [open]);
}

/**
 * Puts the bar in the browser's top layer, above every floating panel (lists, the date picker's panel, tips), which
 * live there too: z-index can't order the top layer, so each panel shown later brings the bar back above it (it is
 * marked `data-above-floating`, see `useTopLayer`), and a modal dialog, opened later still, stays above it. Out of the
 * page's flow there, its room stays: an empty box as tall as it, after it. Where the browser has no Popover API, the
 * bar stays sticky in the page.
 */
function useBarAboveFloating(bar: RefObject<HTMLElement | null>, room: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const element = bar.current!;
    if (!element.showPopover) return;
    const space = room.current!;
    element.showPopover();
    element.setAttribute("data-above-floating", "");
    const measure = () => space.style.setProperty("block-size", `${element.offsetHeight}px`);
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    return () => {
      resized.disconnect();
      element.removeAttribute("data-above-floating");
      if (element.isConnected) element.hidePopover();
    };
  }, [bar, room]);
}

/** The buttons among the actions: transparent, like the bar's links, unless they say otherwise. */
const ACTION_DEFAULT = { variant: "transparent" } as const;

/**
 * The site's bar, sticky at the top and as wide as the screen (its line goes from edge to edge, its content sits in a
 * wrapper): the brand at its start, the links, and the actions at its end. Below `collapse`
 * pixels wide the links and actions move into a phone menu, opened by a button: it covers the page under the bar,
 * scrolls when it doesn't fit (a phone held sideways), keeps the page behind still (its scrollbar's room kept, so nothing moves), and closes on Escape, on anything
 * tapped in it, and when the screen widens (`@sharadox/menu-web-library`). Links are transparent index buttons, like the
 * menu button and the buttons among the actions (`ButtonDefault`), unless given a variant; the current
 * page's is chosen (the same variant, active, still taking clicks) and marked `aria-current`. The bar's links, its
 * actions (their box, which the actions inside take), the menu button and the phone menu's links are medium, unless
 * the bar or a part is given a size.
 *
 * The bar is a box like any other, outlined in foreground, enabled and opaque (its see-through tint made whole) by
 * default, but its line runs only along its edge on the page (the bottom), from edge to edge of the screen, whatever its
 * variant. It stays above every floating panel (in the browser's top layer, raised again after each), under a modal
 * dialog.
 *
 * It builds on Box: every base property reaches the bar (a `header`) and wins: its variant, color and state, its
 * square corners to a corner, its padding to a padding (the menu's background and padding, likewise, to its own). Its parts take the bar's color, color
 * style, corner, line, size and glass, then their own: `wrapper`, `brandBox`, `list` (the bar's links), `actionsBox`,
 * `menuButton`, `menu` (the phone menu), `menuList`, `menuActionsBox` and `link` (every link).
 *
 * @example
 * <Navigation brand={<Button href="/en" variant="inline">Name</Button>} label="Main" links={links} actions={<StyleSwitch … />} menuLabel="Open the menu" closeLabel="Close the menu" />
 */
export function Navigation({
  brand,
  label,
  links,
  actions,
  menuLabel,
  closeLabel,
  collapse = 960,
  wrapper,
  brandBox,
  list,
  actionsBox,
  menuButton,
  menu: menuBox,
  menuList,
  menuActionsBox,
  link: linkBox,
  className,
  ...base
}: NavigationProperties) {
  const id = useId();
  const menu = useMenu({ wide: `(min-width: ${collapse}px)`, id });
  useKeptScrollbar(menu.open);
  const shown = usePresence(menu.open);
  const bar = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  useBarAboveFloating(bar, room);
  const part = (own: typeof list) => partProperties(base, own);
  // What is drawn on the bar (the phone menu sits apart): on a filled bar, the text on its fill.
  const onBar = (own: typeof list) => insidePartProperties(base, own);
  const drawLinks = (direction: "left-to-right" | "top-to-bottom") =>
    links.map((link) => (
      <Button
        key={link.href}
        variant="transparent"
        size="medium"
        {...(direction === "left-to-right" ? onBar(linkBox) : part(linkBox))}
        chosen={link.current}
        href={link.href}
        aria-current={link.current ? "page" : undefined}
        className={classNames(direction === "top-to-bottom" && styles.menuLink, linkBox?.className)}
      >
        {link.label}
      </Button>
    ));
  return (
    <>
      <Box
        as="header"
        variant="outlined"
        color="foreground"
        state="enabled"
        background="opaque"
        {...ownProperties(base, {
          popover: "manual",
          "data-collapse": collapse,
          className: classNames(
            styles.bar,
            base.corner === undefined && styles.straight,
            base.padding === undefined && styles.padded,
            className,
          ),
          ...menu.closer,
        })}
        ref={bar}
      >
        <Wrapper
          justify="space-between"
          gap={16}
          {...onBar(wrapper)}
          // The page's room on each side, none above and below: the bar pads itself.
          className={classNames(wrapper?.padding === undefined && styles.barWrapper, wrapper?.className)}
        >
          <Box justify="start" {...onBar(brandBox)} className={classNames(styles.brand, brandBox?.className)}>
            {brand}
          </Box>
          <Box
            as="nav"
            gap={4}
            wrap="wrap"
            {...onBar(list)}
            aria-label={label}
            className={classNames(styles.wide, list?.className)}
          >
            {drawLinks("left-to-right")}
          </Box>
          {actions !== undefined && (
            <Box
              gap={8}
              wrap="wrap"
              justify="end"
              size="medium"
              {...onBar(actionsBox)}
              className={classNames(styles.wide, actionsBox?.className)}
            >
              <ButtonDefault.Provider value={ACTION_DEFAULT}>{actions}</ButtonDefault.Provider>
            </Box>
          )}
          <Button
            square
            variant="transparent"
            size="medium"
            icon={menu.open ? "close" : "menu"}
            {...ownProperties(onBar(menuButton), {
              ...menu.toggle,
              "aria-label": menu.open ? closeLabel : menuLabel,
              className: classNames(styles.toggle, menuButton?.className),
            })}
          />
        </Wrapper>
      </Box>
      <div ref={room} aria-hidden="true" className={styles.room} />
      {shown.present && (
        <Box
          as="nav"
          direction="top-to-bottom"
          align="stretch"
          justify="start"
          gap={24}
          {...ownProperties(part(menuBox), {
            id,
            ...(shown.leaving && { "data-leaving": "" }),
            onAnimationEnd: shown.onAnimationEnd,
            "aria-label": label,
            "data-lenis-prevent": "",
            className: classNames(
              styles.menu,
              menuBox?.variant === undefined && styles.opaque,
              menuBox?.padding === undefined && styles.menuPadded,
              menuBox?.className,
            ),
            ...menu.closer,
          })}
        >
          <Box direction="top-to-bottom" align="stretch" gap={4} {...part(menuList)}>
            {drawLinks("top-to-bottom")}
          </Box>
          {actions !== undefined && (
            <Box direction="top-to-bottom" align="start" gap={12} {...part(menuActionsBox)} data-menu-actions="">
              <ButtonDefault.Provider value={ACTION_DEFAULT}>{actions}</ButtonDefault.Provider>
            </Box>
          )}
        </Box>
      )}
    </>
  );
}
