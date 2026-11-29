"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@sharadox/icon-web-library/icon";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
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
/** The role colors' icons: any other color has none. */
const ICONS = new Map<string, IconName>([
  ["success", "check"],
  ["information", "bell"],
  ["warn", "warning"],
  ["error", "warning"],
]);
/** How many providers use each stack, kept on the stack itself, so every copy of this module counts the same. */
const USERS = Symbol.for("@sharadox/graphical-user-interface-web-library/notification/users");
type Stack = HTMLElement & { [USERS]?: number };

/**
 * The stack at one position over the page, which every provider's region there joins, so all their notifications
 * line up one after another: the one already on the page, or a new one.
 */
function takeStack(horizontal: string, vertical: string): Stack {
  let stack = [...document.body.children].find(
    (element): element is Stack =>
      element instanceof HTMLElement &&
      element.hasAttribute("data-notification-stack") &&
      element.dataset.horizontal === horizontal &&
      element.dataset.vertical === vertical,
  );
  if (!stack) {
    stack = document.createElement("div");
    stack.className = styles.stack!;
    stack.setAttribute("data-notification-stack", "");
    stack.dataset.horizontal = horizontal;
    stack.dataset.vertical = vertical;
    document.body.append(stack);
  }
  stack[USERS] = (stack[USERS] ?? 0) + 1;
  return stack;
}

/** A provider leaves its stack: the last one out removes it. */
function releaseStack(stack: Stack): void {
  stack[USERS]! -= 1;
  if (stack[USERS] === 0) stack.remove();
}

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
  const error = notification.color === "error";
  useEffect(() => {
    if (!presence.present) onDismiss(notification.id);
  }, [presence.present, notification.id, onDismiss]);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setLeaving(true), error ? duration * 2 : duration);
    return () => clearTimeout(timer);
  }, [paused, error, duration]);
  const icon = ICONS.get(notification.color ?? "");
  return (
    <Box
      variant="outlined"
      color={notification.color ?? "index"}
      state="active"
      gap={8}
      justify="start"
      textAlign="start"
      padding={8}
      {...ownProperties(base, {
        ...(presence.leaving && { "data-leaving": "" }),
        onAnimationEnd: presence.onAnimationEnd,
        role: error ? "alert" : "status",
        className: classNames(styles.notification, base.className),
        onMouseEnter: () => setPaused(true),
        onMouseLeave: () => setPaused(false),
      })}
    >
      {icon && <Icon name={icon} />}
      <p className={styles.message}>{notification.message}</p>
      <Button
        square
        icon="close"
        variant="transparent"
        color="inherit"
        {...ownProperties(partProperties(base, closeButton), {
          "aria-label": dismissLabel,
          onClick: () => setLeaving(true),
        })}
      />
    </Box>
  );
}

/**
 * Shows a notification after every action, at the end of the top (the right, 16 below the site's bar) or anywhere
 * along each axis (`horizontal`, `vertical`), 16 from the page's edges: it goes after a few seconds, or when closed.
 * Each is an outlined card in its color, any of the interface's (`notify("Saved.", "success")`, `"red"`, `"brand"`…;
 * index when none is given), in the active state, with the active tint of every outlined piece under the glass blur.
 * The role colors show their icon (`success`, `information`, `warn`, `error`); any other color, and none, shows none.
 * At most four at once per provider, newest last, 8 apart.
 *
 * Every provider's notifications at the same position share one stack (a column on the page's body, made by the
 * first provider there and removed by the last), so notifications from several providers line up one after another
 * and never overlap; each keeps its own provider's looks.
 *
 * It builds on Box: every base property reaches each notification and wins. Its parts: `region`, its column in the
 * stack, and `closeButton`, each notification's, a transparent square in its notification's color profile (color
 * `inherit`, index), taking its notification's color, color style, corner, line, size and glass, then its own.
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
  // Its position's stack, joined once on the page (none on the server), left when it goes or moves.
  const taken = useRef<Stack | null>(null);
  const join = useCallback(
    (changed: () => void) => {
      const own = takeStack(horizontal, vertical);
      taken.current = own;
      changed();
      return () => {
        taken.current = null;
        releaseStack(own);
      };
    },
    [horizontal, vertical],
  );
  const stack = useSyncExternalStore(
    join,
    () => taken.current,
    () => null,
  );
  const dismiss = useCallback((id: number) => setNotifications((all) => all.filter((item) => item.id !== id)), []);
  const value = useMemo<NotificationContextValue>(
    () => ({
      notify: (message, color) =>
        setNotifications((all) =>
          [...all, { id: ++next.current, message, ...(color !== undefined && { color }) }].slice(-4),
        ),
    }),
    [],
  );
  return (
    <NotificationContext.Provider value={value}>
      {children}
      {stack &&
        createPortal(
          <Box
            as="section"
            direction="top-to-bottom"
            justify="start"
            align="stretch"
            gap={8}
            {...defined(region ?? {})}
            className={classNames(styles.region, region?.className)}
            aria-label={label}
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
          </Box>,
          stack,
        )}
    </NotificationContext.Provider>
  );
}
