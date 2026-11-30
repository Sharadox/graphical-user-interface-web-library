"use client";
import { useId, useLayoutEffect, useRef, type RefObject } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { useMenu } from "@sharadox/menu-web-library/use-menu";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useScrollLock } from "@sharadox/graphical-user-interface-web-library/scroll-lock";
import {
  Box,
  defined,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";
import { Wrapper } from "@sharadox/graphical-user-interface-web-library/wrapper";
import { floatingBackgroundColor } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import type {
  NavigationPosition,
  NavigationProperties,
} from "@sharadox/graphical-user-interface-web-library/navigation/type";
import styles from "./index.module.scss";

/** The bar's background look, which its phone menu wears too: outlined foreground, active, on the page's background. */
const BAR_LOOK = {
  variant: "outlined",
  color: "foreground",
  state: "active",
  background: "index",
} as const;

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
    const root = document.documentElement;
    // Its room above the page (a bar at the top), and its height for the whole page: a bar at the bottom keeps the
    // page's end clear by it, and the phone menu sits beside it.
    const measure = () => {
      const size = `${element.offsetHeight}px`;
      space.style.setProperty("block-size", size);
      root.style.setProperty("--bar-block-size", size);
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    return () => {
      resized.disconnect();
      root.style.removeProperty("--bar-block-size");
      element.removeAttribute("data-above-floating");
      if (element.isConnected) element.hidePopover();
    };
  }, [bar, room]);
}

/** The edge each position takes: the block's start (the top), its end (the bottom), or a side. */
const EDGES: Record<NavigationPosition, "block-start" | "block-end" | "side"> = {
  top: "block-start",
  "vertical-start": "block-start",
  bottom: "block-end",
  "vertical-end": "block-end",
  left: "side",
  right: "side",
  "horizontal-start": "side",
  "horizontal-end": "side",
};

/** The buttons among the actions: transparent, like the bar's links, unless they say otherwise. */
const ACTION_DEFAULT = { variant: "transparent" } as const;

/**
 * The site's bar, sticky at the top (or at another edge, see `position`) and as wide as the screen (its line goes from edge to edge, its content sits in a
 * wrapper): the brand at its start, the links, and the actions at its end. Below `collapse`
 * pixels wide the links and actions move into a phone menu, opened by a button: it covers the page under the bar,
 * scrolls when it doesn't fit (a phone held sideways), keeps the page behind still (its scrollbar's room kept, so nothing moves), and closes on Escape, on anything
 * tapped in it, and when the screen widens (`@sharadox/menu-web-library`). Links are transparent index buttons, like the
 * menu button and the buttons among the actions (`ButtonDefault`), unless given a variant; the current
 * page's is chosen (the same variant, active, still taking clicks) and marked `aria-current`. The bar's links, its
 * actions (their box, which the actions inside take), the menu button and the phone menu's links are medium, unless
 * the bar or a part is given a size.
 *
 * The bar is a box like any other and floats like the other floating pieces: outlined in foreground, active, on the
 * page's background color (`backgroundColor="background"`) by default, but its line runs only along its edge on the
 * page, from edge to edge of the screen, whatever its variant. It stays above every floating panel (in the browser's
 * top layer, raised again after each), under a modal dialog. Its phone menu wears the same background (the bar's
 * variant, color, state, background and background color, glassed alike), square, without a line (the bar's is above
 * it), padded 16 pixels above and on each side, none below; on a filled menu, what is drawn on it takes the text on
 * its fill.
 *
 * It sits at the top, or at any edge (`position`: `top`, `bottom`, `left`, `right`, or following the page's writing,
 * `vertical-start`, `vertical-end`, `horizontal-start`, `horizontal-end`). At the bottom its line is on its top edge
 * and its phone menu opens above it. At a side it is a full-height sidebar `--bar-width` wide (256 by default), its
 * links stacked, its actions at its foot, its line on its inner edge; below `collapse` it is a bar at the top with the
 * menu button. The page keeps room for it on its edge (an empty box above the page at the top, the root's padding
 * elsewhere), and sets `--bar-inset-block-start`, `-block-end`, `-inline-start` and `-inline-end` on the root for what
 * keeps clear of it (notifications), and `--bar-block-size` (its measured height).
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
  position = "top",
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
  // The page behind the phone menu holds still, its scrollbar's room kept, so nothing moves sideways.
  useScrollLock(menu.open);
  const shown = usePresence(menu.open);
  const bar = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  useBarAboveFloating(bar, room);
  const part = (own: typeof list) => partProperties(base, own);
  // What is drawn on the bar: on a filled bar, the text on its fill.
  const onBar = (own: typeof list) => insidePartProperties(base, own);
  // The bar's background look, which the phone menu wears too (its own look wins there).
  const barLook = {
    ...BAR_LOOK,
    ...defined({
      variant: base.variant,
      color: base.color,
      state: base.state,
      background: base.background,
    }),
  };
  // On the page's background color (or one passed), unless filled: then its fill is its own color's.
  const barBackground = floatingBackgroundColor({
    variant: barLook.variant,
    color: barLook.color,
    backgroundColor: base.backgroundColor,
  });
  const menuPart = part(menuBox);
  // What is drawn on the phone menu: on a filled menu, the text on its fill.
  const onMenu = (own: typeof list) =>
    insidePartProperties({ ...base, ...defined({ variant: menuBox?.variant }) }, own);
  const drawLinks = (direction: "left-to-right" | "top-to-bottom") =>
    links.map((link) => (
      <Button
        key={link.href}
        variant="transparent"
        size="medium"
        {...(direction === "left-to-right" ? onBar(linkBox) : onMenu(linkBox))}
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
        {...BAR_LOOK}
        {...ownProperties(base, {
          backgroundColor: barBackground,
          popover: "manual",
          "data-collapse": collapse,
          "data-position": position,
          "data-edge": EDGES[position],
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
            className={classNames(styles.wide, styles.list, list?.className)}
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
              className={classNames(styles.wide, styles.actions, actionsBox?.className)}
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
          {...barLook}
          {...ownProperties(menuPart, {
            // The menu's own variant or background color, else the bar's.
            backgroundColor: floatingBackgroundColor({
              variant: menuPart.variant ?? barLook.variant,
              color: menuPart.color ?? barLook.color,
              backgroundColor: menuPart.backgroundColor ?? base.backgroundColor,
            }),
            id,
            ...(shown.leaving && { "data-leaving": "" }),
            onAnimationEnd: shown.onAnimationEnd,
            "aria-label": label,
            "data-lenis-prevent": "",
            className: classNames(
              styles.menu,
              menuPart.corner === undefined && styles.straight,
              menuBox?.padding === undefined && styles.menuPadded,
              menuBox?.className,
            ),
            ...menu.closer,
          })}
        >
          <Box direction="top-to-bottom" align="stretch" gap={4} {...onMenu(menuList)}>
            {drawLinks("top-to-bottom")}
          </Box>
          {actions !== undefined && (
            <Box direction="top-to-bottom" align="start" gap={12} {...onMenu(menuActionsBox)} data-menu-actions="">
              <ButtonDefault.Provider value={ACTION_DEFAULT}>{actions}</ButtonDefault.Provider>
            </Box>
          )}
        </Box>
      )}
    </>
  );
}
