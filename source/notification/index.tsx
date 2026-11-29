"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import type {
  Notification,
  NotificationContextValue,
  NotificationProviderProperties,
} from "@sharadox/graphical-user-interface-web-library/notification/type";
import styles from "./index.module.scss";

const NotificationContext = createContext<NotificationContextValue>({ notify: () => {} });
const ICONS = { success: "check", information: "bell", warn: "warning", error: "warning", plain: undefined } as const;
/** Each tone's color, the interface's color of that role: a plain notification is index. */
const COLORS = {
  success: "success",
  information: "information",
  warn: "warn",
  error: "error",
  plain: "index",
} as const;

/**
 * The notifications shown after each action, from anywhere under `NotificationProvider`.
 *
 * @example
 * const { notify } = useNotification();
 * notify("Saved.");
 */
export function useNotification(): NotificationContextValue {
  return useContext(NotificationContext);
}

/**
 * One notification: hides itself after `duration` (not while the pointer is on it), or with its close button, leaving
 * the way it came before it goes.
 */
function NotificationItem({
  notification,
  duration,
  dismissLabel,
  onDismiss,
  base,
  closeButton,
}: {
  base: Omit<BaseProperties, "children">;
  closeButton: PartProperties | undefined;
  notification: Notification;
  duration: number;
  dismissLabel: string;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const presence = usePresence(!leaving);
  useEffect(() => {
    if (!presence.present) onDismiss(notification.id);
  }, [presence.present, notification.id, onDismiss]);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setLeaving(true), notification.tone === "error" ? duration * 2 : duration);
    return () => clearTimeout(timer);
  }, [paused, notification, duration]);
  const icon = ICONS[notification.tone];
  return (
    <Box
      variant="outlined"
      color={COLORS[notification.tone]}
      state="active"
      gap={8}
      justify="start"
      textAlign="start"
      padding={8}
      {...ownProperties(base, {
        ...(presence.leaving && { "data-leaving": "" }),
        onAnimationEnd: presence.onAnimationEnd,
        role: notification.tone === "error" ? "alert" : "status",
        className: classNames(styles.notification, base.variant === undefined && styles.frosted, base.className),
        onMouseEnter: () => setPaused(true),
        onMouseLeave: () => setPaused(false),
      })}
    >
      {icon && <Icon name={icon} />}
      <p className={styles.message}>{notification.message}</p>
      <Button
        square
        icon="close"
        color="inherit"
        chosen={closeButton?.state === undefined}
        {...ownProperties(partProperties(base, closeButton), {
          "aria-label": dismissLabel,
          onClick: () => setLeaving(true),
        })}
      />
    </Box>
  );
}

/**
 * Shows a notification after every action, at the end of the top (the right, below the site's bar) or anywhere along
 * each axis (`horizontal`, `vertical`): it goes after a few seconds, or when closed. Each is an outlined card in its
 * tone's color (the interface's `success`, `information`, `warn` or `error`; index for a `plain` one, which has no
 * icon), in the active state, its icon telling its tone; a color passed wins. At most four at once, newest last.
 *
 * It builds on Box: every base property reaches each notification and wins. Its parts: `region`, the column that
 * holds them, and `closeButton`, each notification's, which wears its notification's color profile (color `inherit`,
 * the active look while still taking clicks), takes its notification's color, color style, corner, line, size and
 * glass, then its own (a `state` passed replaces the active look).
 *
 * @example
 * <NotificationProvider label="Notifications" dismissLabel="Dismiss" vertical="end">{children}</NotificationProvider>
 */
export function NotificationProvider({
  label,
  dismissLabel,
  duration = 5000,
  horizontal = "end",
  vertical = "start",
  region,
  closeButton,
  children,
  ...base
}: NotificationProviderProperties) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const next = useRef(0);
  const dismiss = useCallback((id: number) => setNotifications((all) => all.filter((item) => item.id !== id)), []);
  const value = useMemo<NotificationContextValue>(
    () => ({
      notify: (message, tone = "success") =>
        setNotifications((all) => [...all, { id: ++next.current, message, tone }].slice(-4)),
    }),
    [],
  );
  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Box
        as="section"
        direction="top-to-bottom"
        justify="start"
        align="stretch"
        gap={8}
        {...defined(region ?? {})}
        className={classNames(styles.region, region?.className)}
        aria-label={label}
        data-horizontal={horizontal}
        data-vertical={vertical}
      >
        {notifications.map((item) => (
          <NotificationItem
            key={item.id}
            notification={item}
            duration={duration}
            dismissLabel={dismissLabel}
            onDismiss={dismiss}
            base={base}
            closeButton={closeButton}
          />
        ))}
      </Box>
    </NotificationContext.Provider>
  );
}
