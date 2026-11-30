"use client";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { responsiveAttributes } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { BoxDirection } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type {
  SideMenuOrientation,
  SideMenuProperties,
} from "@sharadox/graphical-user-interface-web-library/side-menu/type";
import styles from "./index.module.scss";

/** A row on phones, a column from 640. */
const PHONE_ROW: Responsive<SideMenuOrientation> = { base: "horizontal", 640: "vertical" };

/** How long a glide may take before reading marks sections again, where the browser has no `scrollend`. */
const GLIDE_MILLISECONDS = 1000;

/** Each orientation's direction, for every width or per breakpoint. */
function directionOf(orientation: Responsive<SideMenuOrientation>): Responsive<BoxDirection> {
  const one = (each: SideMenuOrientation): BoxDirection => (each === "vertical" ? "top-to-bottom" : "left-to-right");
  if (typeof orientation !== "object") return one(orientation);
  return Object.fromEntries(
    Object.entries(orientation).map(([width, each]) => [width, one(each as SideMenuOrientation)]),
  ) as Responsive<BoxDirection>;
}

/** Whether the visitor asked for less motion. */
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * An application area's side menu: a sticky list of links to the sections on its page. Choosing one glides there
 * (smoothly, even mid-scroll, or at once for reduced motion), marks it at once and moves the keyboard's focus to the
 * section; while reading, the menu marks the first section in the top half of the screen (IntersectionObserver; the
 * last one at the very bottom of the page), as the active state and `aria-current="location"`. A column beside the
 * page (`vertical`) or a row that scrolls across it (`horizontal`, keeping the current item in view): a row on phones
 * and a column from 640 by default, any orientation per breakpoint. Give the sections a `scroll-margin-top` clearing the
 * site's bar.
 *
 * It builds on Box: every base property reaches the `nav` and wins over its defaults (index, medium, sticky). Its
 * parts, `list` (the `ul`) and `item` (each link: transparent, from the start), take the menu's color (on a filled menu,
 * the text on its fill), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <SideMenu label="On This Page" items={[{ id: "name", label: "Name", icon: "user" }, { id: "email", label: "Email" }]} />
 */
export function SideMenu({
  label,
  items,
  orientation = PHONE_ROW,
  rootMargin = "0px 0px -50% 0px",
  onCurrentChange,
  list,
  item,
  className,
  ...base
}: SideMenuProperties) {
  const [current, setCurrent] = useState(items[0]?.id);
  // What the handlers and the observer share, changed outside rendering only.
  const shared = useRef({
    gliding: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    current: items[0]?.id,
    onCurrentChange,
  });
  useLayoutEffect(() => {
    shared.current.onCurrentChange = onCurrentChange;
  });
  const listElement = useRef<HTMLUListElement>(null);
  const ids = items.map((each) => each.id).join(" ");
  useEffect(() => {
    const order = ids.split(" ");
    const memory = shared.current;
    const mark = (id: string) => {
      if (memory.gliding || id === memory.current) return;
      memory.current = id;
      setCurrent(id);
      memory.onCurrentChange?.(id);
    };
    const reading = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) reading.set(entry.target.id, entry.isIntersecting);
        const first = order.find((id) => reading.get(id));
        if (first !== undefined) mark(first);
      },
      { rootMargin },
    );
    for (const id of order) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    // At the very bottom, the last sections may never reach the top half: the last one is being read.
    const bottom = () => {
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 1) mark(order.at(-1)!);
    };
    const stopped = () => {
      clearTimeout(memory.timer);
      memory.gliding = false;
    };
    addEventListener("scroll", bottom, { passive: true });
    addEventListener("scrollend", stopped);
    return () => {
      observer.disconnect();
      removeEventListener("scroll", bottom);
      removeEventListener("scrollend", stopped);
      stopped();
    };
  }, [ids, rootMargin]);
  // In a row, the current item scrolls into the row's view.
  useEffect(() => {
    const row = listElement.current!;
    const chosen = row.querySelector<HTMLElement>('[aria-current="location"]');
    if (!chosen) return;
    const around = row.getBoundingClientRect();
    const own = chosen.getBoundingClientRect();
    const past =
      own.right > around.right ? own.right - around.right : own.left < around.left ? own.left - around.left : 0;
    if (past !== 0) row.scrollBy({ left: past, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [current]);
  const glide = (event: MouseEvent<HTMLElement>, id: string) => {
    event.preventDefault();
    const memory = shared.current;
    clearTimeout(memory.timer);
    memory.gliding = false;
    memory.current = id;
    setCurrent(id);
    memory.onCurrentChange?.(id);
    const section = document.getElementById(id);
    if (!section) return;
    memory.gliding = true;
    memory.timer = setTimeout(() => (memory.gliding = false), GLIDE_MILLISECONDS);
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    history.replaceState(history.state, "", `#${id}`);
    // The keyboard goes on from the section, as after a skip link.
    if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
  };
  const listPart = insidePartProperties(base, list);
  const itemPart = insidePartProperties(base, item);
  return (
    <Box
      as="nav"
      color="index"
      size="medium"
      direction="top-to-bottom"
      align="stretch"
      {...defined(base)}
      {...responsiveAttributes("data-orientation", orientation)}
      aria-label={label}
      className={classNames(styles.menu, className)}
    >
      <Box
        as="ul"
        direction={directionOf(orientation)}
        justify="start"
        align="stretch"
        gap={4}
        {...listPart}
        ref={listElement}
        className={classNames(styles.list, listPart.className)}
      >
        {items.map((each) => (
          <li key={each.id} className={styles.item}>
            <Button
              variant="transparent"
              justify="start"
              textAlign="start"
              {...(each.icon && { icon: each.icon })}
              {...ownProperties(itemPart, {
                href: `#${each.id}`,
                chosen: each.id === current,
                ...(each.id === current && { "aria-current": "location" }),
              })}
              // The caller's click first; preventing its default keeps the menu from gliding.
              onClick={(event: MouseEvent<HTMLElement>) => {
                (itemPart.onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
                if (!event.defaultPrevented) glide(event, each.id);
              }}
            >
              {each.label}
            </Button>
          </li>
        ))}
      </Box>
    </Box>
  );
}
