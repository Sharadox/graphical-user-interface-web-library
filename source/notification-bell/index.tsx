"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Badge } from "@sharadox/graphical-user-interface-web-library/badge";
import {
  Box,
  defined,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { colorIcon } from "@sharadox/graphical-user-interface-web-library/color-icon";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type {
  BellNotification,
  NotificationBellProperties,
} from "@sharadox/graphical-user-interface-web-library/notification-bell/type";
import styles from "./index.module.scss";

/** Each unit's length in seconds, from the largest down. */
const UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 86_400],
  ["month", 30 * 86_400],
  ["week", 7 * 86_400],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** How often the times are written again while the panel is open. */
const REFRESH_MILLISECONDS = 60_000;

/** The most the badge counts before it says "99+". */
const MOST_SHOWN = 99;

/**
 * How long ago a time was, in the locale's words ("5 minutes ago", "yesterday"), in the largest unit that fits.
 *
 * @example
 * relativeTime(notification.time, Date.now(), "en"); // "5 minutes ago"
 */
export function relativeTime(time: Date | number, now: number, locale: string): string {
  const seconds = Math.round((Number(time) - now) / 1000);
  const [unit, length] = UNITS.find(([, each]) => Math.abs(seconds) >= each) ?? ["second", 1];
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(Math.round(seconds / length), unit);
}

/**
 * How many notifications are unread.
 *
 * @example
 * unreadCount(notifications); // 2
 */
export function unreadCount(notifications: readonly BellNotification[]): number {
  return notifications.filter((each) => !each.read).length;
}

/**
 * The bell beside the profile picture, keeping the latest notifications: a button with the bell icon and the unread
 * count in a badge (99+ past 99; its name says how many, `unreadLabel`) that opens a panel beside it (below, at its
 * end, flipping where there is no room), in the browser's top layer. The panel is a non-modal dialog named `label`
 * that takes the focus as it opens; Escape closes it and gives the focus back to the bell, as does pressing the bell
 * again; a press outside or the focus leaving both closes it. It lists the notifications given (newest first), each
 * in its color with the role colors' icons, its message and how long ago it came (written again every minute while
 * open), unread ones marked; or `emptyLabel`. With `onRead`, `onReadAll` and `onClear` it has buttons to mark one or
 * all as read and to clear them. Data only: where the notifications come from, and what reading does, is the site's.
 *
 * It builds on its button (and so on Box): every button property works and wins over its defaults (outlined, index,
 * medium; square without a count; active while open). Its parts: `panel` (the bell's variant, outlined for an inline
 * one, active, on the background's tint; padded 8), `header`, `badge`, `list`, `item` (transparent, in its
 * notification's color), `readButton`, `readAllButton`, `clearButton`, each taking the bell's color (inside a
 * filled panel, the text on its fill), color style, corner, line, size and glass, then its own.
 *
 * @example
 * <NotificationBell label="Notifications" emptyLabel="Nothing new." unreadLabel={(count) => `${count} unread`}
 *   notifications={latest} onRead={markRead} readLabel="Mark as Read" />
 */
export function NotificationBell({
  label,
  notifications,
  emptyLabel,
  unreadLabel,
  onRead,
  readLabel,
  onReadAll,
  readAllLabel,
  onClear,
  clearLabel,
  locale = "en",
  panel,
  header,
  badge,
  list,
  item,
  readButton,
  readAllButton,
  clearButton,
  ...base
}: NotificationBellProperties) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const panelElement = useRef<HTMLDivElement>(null);
  const bellElement = useRef<HTMLSpanElement>(null);
  const panelId = useId();
  const buttonId = useId();
  const count = unreadCount(notifications);
  useTopLayer(panelElement, open, { placement: { horizontal: "aligned", vertical: "end" } });
  useEffect(() => {
    if (!open) return;
    panelElement.current!.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (!bellElement.current!.contains(event.target as Node)) setOpen(false);
    };
    // Written for now as it opens, then every minute.
    const update = () => setNow(Date.now());
    const opened = setTimeout(update, 0);
    const refresh = setInterval(update, REFRESH_MILLISECONDS);
    document.addEventListener("pointerdown", outside);
    return () => {
      clearTimeout(opened);
      clearInterval(refresh);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  // An action that removed the button the focus was on (marking one read, all read, clearing) loses the focus to the
  // page: it goes to the next item's read button (else the one before), or to the panel, so the keyboard keeps working
  // (Escape still closes it). Where the focus last was in the panel: the item it was in (-1 outside any item).
  const focusedItem = useRef<number | undefined>(undefined);
  const noteFocus = (event: FocusEvent<HTMLElement>) => {
    const items = [...event.currentTarget.querySelectorAll("[data-bell-item]")];
    focusedItem.current = items.findIndex((each) => each.contains(event.target));
  };
  useLayoutEffect(() => {
    const from = focusedItem.current;
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (!open || from === undefined || !lost) return;
    focusedItem.current = undefined;
    const panelNode = panelElement.current!;
    const buttons = [...panelNode.querySelectorAll("[data-bell-item]")].map((each) => each.querySelector("button"));
    const next = from < 0 ? undefined : (buttons.slice(from).find(Boolean) ?? buttons.slice(0, from).findLast(Boolean));
    (next ?? panelNode).focus({ preventScroll: true });
  });
  // Escape closes it, giving the focus back to the bell.
  const escape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    setOpen(false);
    document.getElementById(buttonId)!.focus();
  };
  // The focus going somewhere else on the page (not between the bell and its panel) closes it.
  const leave = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && !event.currentTarget.closest("[data-bell]")!.contains(next)) setOpen(false);
  };
  const panelLook = { variant: floatingVariant(base) ?? "outlined", ...partProperties(base, panel) };
  const inside = (part: PartProperties | undefined) => insidePartProperties(panelLook, part);
  const headerPart = inside(header);
  const listPart = inside(list);
  const { color: itemColor, ...itemPart } = inside(item);
  return (
    <span ref={bellElement} className={styles.bell} data-bell="">
      <Button
        square={count === 0 && base.prefix === undefined && base.suffix === undefined}
        variant="outlined"
        color="index"
        size="medium"
        {...ownProperties(base, {
          id: buttonId,
          icon: "bell" as const,
          "aria-label": count > 0 ? `${label}, ${unreadLabel(count)}` : label,
          "aria-haspopup": "dialog" as const,
          "aria-expanded": open,
          "aria-controls": panelId,
          chosen: open,
          "data-notification-bell": "",
          onClick: () => setOpen(!open),
          onKeyDown: escape,
          onBlur: leave,
        })}
      >
        {count > 0 && (
          <Badge
            {...partProperties(base, badge)}
            size={badge?.size ?? "small"}
            aria-hidden="true"
            className={classNames(styles.badge, badge?.className)}
          >
            {count > MOST_SHOWN ? `${MOST_SHOWN}+` : count}
          </Badge>
        )}
      </Button>
      <Box
        color="index"
        direction="top-to-bottom"
        align="stretch"
        justify="start"
        textAlign="start"
        gap={8}
        padding={8}
        state="active"
        {...defined(panelLook)}
        backgroundColor={floatingBackgroundColor(panelLook)}
        ref={panelElement}
        id={panelId}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        popover="manual"
        data-bell-panel=""
        {...(open && { "data-open": "" })}
        className={classNames(styles.panel, panel?.className)}
        onKeyDown={escape}
        onFocus={noteFocus}
        onBlur={leave}
      >
        <Box
          justify="space-between"
          gap={8}
          wrap="wrap"
          {...headerPart}
          className={classNames(styles.header, headerPart.className)}
        >
          <p className={styles.title}>{label}</p>
          {onReadAll && count > 0 && (
            <Button
              variant="transparent"
              {...ownProperties(inside(readAllButton), { "aria-label": readAllLabel, onClick: onReadAll })}
            >
              {readAllLabel}
            </Button>
          )}
          {onClear && notifications.length > 0 && (
            <Button
              variant="transparent"
              icon="trash"
              {...ownProperties(inside(clearButton), { "aria-label": clearLabel, onClick: onClear })}
            >
              {clearLabel}
            </Button>
          )}
        </Box>
        {notifications.length === 0 ? (
          <p className={styles.empty}>{emptyLabel}</p>
        ) : (
          <Box
            as="ul"
            direction="top-to-bottom"
            align="stretch"
            gap={4}
            {...listPart}
            data-bell-list=""
            className={classNames(styles.list, listPart.className)}
          >
            {notifications.map((notification) => {
              const icon = colorIcon(notification.color);
              return (
                <Box
                  key={notification.id}
                  as="li"
                  variant="transparent"
                  justify="start"
                  textAlign="start"
                  gap={8}
                  padding={8}
                  {...itemPart}
                  color={item?.color ?? notification.color ?? itemColor ?? "index"}
                  data-bell-item=""
                  {...(!notification.read && { "data-unread": "" })}
                  className={classNames(styles.item, itemPart.className)}
                >
                  {icon && <Icon name={icon} className={styles.icon} />}
                  <span className={styles.body}>
                    <span className={styles.message}>{notification.message}</span>
                    <time className={styles.time} dateTime={new Date(notification.time).toISOString()}>
                      {relativeTime(notification.time, now, locale)}
                    </time>
                  </span>
                  {onRead && !notification.read && (
                    <Button
                      square
                      icon="check"
                      variant="transparent"
                      color="inherit"
                      {...ownProperties(insidePartProperties({ ...itemPart, variant: "transparent" }, readButton), {
                        "aria-label": readLabel,
                        onClick: () => onRead(notification.id),
                      })}
                    />
                  )}
                </Box>
              );
            })}
          </Box>
        )}
      </Box>
    </span>
  );
}
