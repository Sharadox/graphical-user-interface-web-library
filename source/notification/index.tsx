"use client";
import {
  type FocusEvent,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@sharadox/icon-web-library/icon";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { floatingBackgroundColor } from "@sharadox/graphical-user-interface-web-library/floating-variant";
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

/** The most notifications a stack shows at once, whatever their colors and providers. */
const LIMIT = 5;
/** A provider: its stack (its position, horizontal then vertical) is kept in the store's `positions`. */
type Owner = object;
interface Shown extends Notification {
  owner: Owner;
}
/**
 * Every notification on the page, from every provider, in the order they came (their ids count up across the page):
 * one store for every copy of this module, so each stack counts and orders all of its notifications together.
 */
interface Store {
  sequence: number;
  shown: readonly Shown[];
  listeners: Set<() => void>;
  positions: WeakMap<Owner, string>;
  /** The notifications under the pointer or holding the keyboard's focus: while any is, none on the page leaves. */
  held: Set<object>;
}
const STORE = Symbol.for("@sharadox/graphical-user-interface-web-library/notification/store");
const store: Store = ((globalThis as { [STORE]?: Store })[STORE] ??= {
  sequence: 0,
  shown: [],
  listeners: new Set(),
  positions: new WeakMap(),
  held: new Set(),
});
const NONE: readonly Shown[] = [];

/** Changes what is shown, keeping each stack to its limit (its oldest go first), and tells every provider. */
function change(shown: readonly Shown[]): void {
  const counts = new Map<string, number>();
  const stackOf = (each: Shown) => store.positions.get(each.owner)!;
  for (const each of shown) counts.set(stackOf(each), (counts.get(stackOf(each)) ?? 0) + 1);
  store.shown = shown.filter((each) => {
    const count = counts.get(stackOf(each))!;
    counts.set(stackOf(each), count - 1);
    return count <= LIMIT;
  });
  tell();
}

const subscribe = (listener: () => void) => {
  store.listeners.add(listener);
  return () => void store.listeners.delete(listener);
};

const tell = () => {
  for (const listener of store.listeners) listener();
};
/** Whether any notification on the page is held (hovered or focused), so that none leaves. */
const anyHeld = () => store.held.size > 0;

/** Whether a stack at this vertical position grows up from the bottom, so its newest notification comes last. */
const fromTheBottom = (vertical: string) => vertical === "end" || vertical === "bottom";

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
 * One notification: hides itself after `duration` (not while the pointer is on any notification on the page, or the
 * keyboard's focus is in one), or with its close button, leaving
 * the way it came before it goes.
 */
function NotificationItem({
  notification,
  duration,
  dismissLabel,
  onDismiss,
  base,
  closeButton,
  order,
}: {
  base: Omit<BaseProperties, "children">;
  closeButton: PartProperties | undefined;
  notification: Notification;
  /** Its place in its stack: by time, newest first, or newest last in a stack at the bottom. */
  order: number;
  duration: number;
  dismissLabel: string;
  onDismiss: (id: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const element = useRef<HTMLElement>(null);
  const held = hovered || focused;
  // Held, it holds every notification on the page; released (or gone), it lets them go on.
  useEffect(() => {
    if (!held) return;
    const token = {};
    store.held.add(token);
    tell();
    return () => {
      store.held.delete(token);
      tell();
    };
  }, [held]);
  const paused = useSyncExternalStore(subscribe, anyHeld, anyHeld);
  const presence = usePresence(!leaving);
  const error = notification.color === "error";
  useEffect(() => {
    if (!presence.present) onDismiss(notification.id);
  }, [presence.present, notification.id, onDismiss]);
  useEffect(() => {
    if (paused) return;
    // Still under the pointer when its time comes (it came in under a pointer that hasn't moved): kept until it leaves.
    const timer = setTimeout(
      () => (element.current!.matches(":hover") ? setHovered(true) : setLeaving(true)),
      error ? duration * 2 : duration,
    );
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
        // A background color passed tints it, unless it is filled: then its fill is its own color's.
        backgroundColor: floatingBackgroundColor({
          variant: base.variant ?? "outlined",
          color: base.color ?? notification.color,
          backgroundColor: base.backgroundColor,
        }),
        ...(presence.leaving && { "data-leaving": "" }),
        onAnimationEnd: presence.onAnimationEnd,
        role: error ? "alert" : "status",
        className: classNames(styles.notification, base.className),
        style: { ...base.style, order },
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false),
        onFocus: () => setFocused(true),
        onBlur: (event: FocusEvent<HTMLElement>) =>
          setFocused(event.currentTarget.contains(event.relatedTarget as Node | null)),
      })}
      // Its own, so the timer can tell whether the pointer is still on it.
      ref={element}
    >
      {icon && <Icon name={icon} />}
      <p className={styles.message}>{notification.message}</p>
      <Button
        square
        icon="close"
        variant="transparent"
        color="inherit"
        {...ownProperties(insidePartProperties(base, closeButton), {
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
 * index when none is given), active on the `background` color's see-through tint like every floating piece.
 * The role colors show their icon (`success`, `information`, `warn`, `error`); any other color, and none, shows none.
 * At most five at once in each stack, whatever their colors and providers (a sixth sends the oldest away), 8 apart, by
 * time: a new one comes first at the top and the center, pushing the others down, and last at the bottom, pushing them
 * up. While the pointer is on any notification on the page, or the keyboard's focus is in one, none leaves, in any stack;
each one's whole time starts again once none is held.
 *
 * Every provider's notifications at the same position share one stack (a column on the page's body, made by the
 * first provider there and removed by the last), so notifications from several providers line up together by time
 * and never overlap; each keeps its own provider's looks.
 *
 * It builds on Box: every base property reaches each notification and wins. Its parts: `region`, its notifications'
 * section in the stack (it draws no box of its own, so they line up among the others), and `closeButton`, each notification's, a transparent square in its notification's color profile (color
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
  // Its own notifications, among every provider's in the page's store; the stack it notifies into.
  const [owner] = useState<Owner>(() => {
    const created = {};
    store.positions.set(created, `${horizontal} ${vertical}`);
    return created;
  });
  const all = useSyncExternalStore(
    subscribe,
    () => store.shown,
    () => NONE,
  );
  const notifications = useMemo(() => all.filter((each) => each.owner === owner), [all, owner]);
  // Moved: its notifications count in the new stack (making room there, oldest first). Gone: so are they.
  useLayoutEffect(() => {
    if (store.positions.get(owner) === `${horizontal} ${vertical}`) return;
    store.positions.set(owner, `${horizontal} ${vertical}`);
    change(store.shown);
  }, [owner, horizontal, vertical]);
  useEffect(() => () => change(store.shown.filter((each) => each.owner !== owner)), [owner]);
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
  const dismiss = useCallback((id: number) => change(store.shown.filter((each) => each.id !== id)), []);
  const value = useMemo<NotificationContextValue>(
    () => ({
      notify: (message, color) =>
        change([...store.shown, { id: ++store.sequence, message, ...(color !== undefined && { color }), owner }]),
    }),
    [owner],
  );
  const direction = fromTheBottom(vertical) ? 1 : -1;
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
                order={direction * item.id}
              />
            ))}
          </Box>,
          stack,
        )}
    </NotificationContext.Provider>
  );
}
