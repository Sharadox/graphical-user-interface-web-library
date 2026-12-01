import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  NotificationBell,
  relativeTime,
  unreadCount,
} from "@sharadox/graphical-user-interface-web-library/notification-bell";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import type {
  BellNotification,
  NotificationBellProperties,
} from "@sharadox/graphical-user-interface-web-library/notification-bell/type";

const NOW = new Date("2026-11-30T12:00:00.000Z").getTime();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NOTIFICATIONS: BellNotification[] = [
  { id: "1", message: "New sign-in.", color: "warn", time: NOW - 5 * 60_000 },
  { id: "2", message: "Picture saved.", color: "success", time: new Date(NOW - 2 * 3_600_000), read: true },
  { id: "3", message: "Welcome.", time: NOW - 3 * 86_400_000 },
];

const unread = (count: number) => `${count} unread`;

function Bell(properties: Partial<Parameters<typeof NotificationBell>[0]>) {
  return (
    <NotificationBell
      label="Notifications"
      emptyLabel="Nothing new."
      unreadLabel={unread}
      notifications={NOTIFICATIONS}
      {...properties}
    />
  );
}

const bell = () => document.querySelector<HTMLButtonElement>("[data-notification-bell]")!;
const panel = () => document.querySelector<HTMLElement>("[data-bell-panel]")!;

test("relativeTime: the time since, in the locale's words", () => {
  expect(relativeTime(NOW - 10_000, NOW, "en")).toBe("10 seconds ago");
  expect(relativeTime(NOW - 5 * 60_000, NOW, "en")).toBe("5 minutes ago");
  expect(relativeTime(NOW - 2 * 3_600_000, NOW, "en")).toBe("2 hours ago");
  expect(relativeTime(NOW - 86_400_000, NOW, "en")).toBe("yesterday");
  expect(relativeTime(NOW - 14 * 86_400_000, NOW, "en")).toBe("2 weeks ago");
  expect(relativeTime(NOW - 60 * 86_400_000, NOW, "en")).toBe("2 months ago");
  expect(relativeTime(NOW - 800 * 86_400_000, NOW, "en")).toBe("2 years ago");
  expect(relativeTime(NOW, NOW, "pt")).toBe("agora");
});

test("unreadCount: those not read", () => {
  expect(unreadCount(NOTIFICATIONS)).toBe(2);
  expect(unreadCount([])).toBe(0);
});

test("a square icon button (outlined, index, medium, following the pointer) with the unread count in its indicator, named with it; closed at first", () => {
  render(<Bell />);
  const button = screen.getByRole("button", { name: "Notifications, 2 unread" });
  expect(button).toBe(bell());
  expect(button.querySelector("svg")).not.toBeNull();
  const indicator = button.querySelector(":scope > [data-indicator]")!;
  expect(indicator.textContent).toBe("2");
  // Heard in the bell's name, never twice.
  expect(indicator.getAttribute("aria-hidden")).toBe("true");
  // The indicator's own defaults: small, filled, its host's color, active, at the end of the end.
  expect(indicator.getAttribute("data-size")).toBe("small");
  expect(indicator.getAttribute("data-variant")).toBe("filled");
  expect(indicator.getAttribute("data-color")).toBe("inherit");
  expect(indicator.getAttribute("data-indicator-horizontal")).toBe("end");
  expect(indicator.getAttribute("data-indicator-vertical")).toBe("end");
  expect(button.getAttribute("aria-haspopup")).toBe("dialog");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(button.getAttribute("aria-controls")).toBe(panel().id);
  expect(button.getAttribute("data-variant")).toBe("outlined");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-size")).toBe("medium");
  expect(button.getAttribute("data-state")).toBe("index");
  // Always a square icon button, whatever the count: the count sits over its corner, not beside the icon.
  expect(button.hasAttribute("data-square")).toBe(true);
  expect(button.querySelector("[data-badge]")).toBeNull();
  expect(panel().hasAttribute("data-open")).toBe(false);
});

test("nothing unread: no indicator, named alone; over 99, 99+; with a section, not square", () => {
  const { rerender } = render(<Bell notifications={[]} />);
  expect(screen.getByRole("button", { name: "Notifications" }).hasAttribute("data-square")).toBe(true);
  expect(bell().querySelector("[data-indicator]")).toBeNull();
  const many = Array.from({ length: 120 }, (_, index) => ({ id: `${index}`, message: "M", time: NOW }));
  rerender(<Bell notifications={many} />);
  expect(bell().querySelector("[data-indicator]")!.textContent).toBe("99+");
  expect(screen.getByRole("button", { name: "Notifications, 120 unread" })).toBeTruthy();
  rerender(<Bell notifications={many} indicator={{ maximum: 9 }} />);
  expect(bell().querySelector("[data-indicator]")!.textContent).toBe("9+");
  rerender(<Bell suffix="Inbox" />);
  expect(bell().hasAttribute("data-square")).toBe(false);
});

test("every look of a button: any variant, color, size and state passed wins", () => {
  render(<Bell variant="filled" color="red" size="large" state="enabled" />);
  expect(bell().getAttribute("data-variant")).toBe("filled");
  expect(bell().getAttribute("data-color")).toBe("red");
  expect(bell().getAttribute("data-size")).toBe("large");
  expect(bell().getAttribute("data-state")).toBe("enabled");
});

test("pressing it opens a dialog beside it, in the top layer, in its look, active; the focus goes in", () => {
  render(<Bell variant="filled" color="brand" />);
  fireEvent.click(bell());
  const dialog = screen.getByRole("dialog", { name: "Notifications" });
  expect(dialog).toBe(panel());
  expect(dialog.getAttribute("popover")).toBe("manual");
  expect(dialog.hasAttribute("data-open")).toBe(true);
  expect(dialog.getAttribute("data-variant")).toBe("filled");
  expect(dialog.getAttribute("data-color")).toBe("brand");
  expect(dialog.getAttribute("data-state")).toBe("active");
  expect(bell().getAttribute("aria-expanded")).toBe("true");
  expect(bell().getAttribute("data-state")).toBe("active");
  expect(document.activeElement).toBe(dialog);
  fireEvent.click(bell());
  expect(panel().hasAttribute("data-open")).toBe(false);
});

test("an outlined bell's panel is outlined on the background's tint", () => {
  render(<Bell />);
  fireEvent.click(bell());
  expect(panel().getAttribute("data-variant")).toBe("outlined");
  expect(panel().getAttribute("data-background-color")).toBe("background");
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(panel().getAttribute("data-opaque-transparency")).toBe("");
  expect(bell().hasAttribute("data-opaque-transparency")).toBe(false);
  cleanup();
  render(<Bell variant="inline" />);
  expect(panel().getAttribute("data-variant")).toBe("outlined");
});

test("it lists the latest, each in its color with its icon, its time, unread ones marked", () => {
  render(<Bell />);
  fireEvent.click(bell());
  const items = [...panel().querySelectorAll("li")];
  expect(items).toHaveLength(3);
  expect(items[0]!.getAttribute("data-color")).toBe("warn");
  expect(items[0]!.getAttribute("data-variant")).toBe("transparent");
  expect(items[0]!.hasAttribute("data-unread")).toBe(true);
  expect(items[0]!.querySelector("svg")).not.toBeNull();
  expect(items[0]!.textContent).toContain("New sign-in.");
  const time = items[0]!.querySelector("time")!;
  expect(time.textContent).toBe("5 minutes ago");
  expect(time.getAttribute("datetime")).toBe(new Date(NOW - 5 * 60_000).toISOString());
  expect(items[1]!.hasAttribute("data-unread")).toBe(false);
  expect(items[1]!.querySelector("time")!.textContent).toBe("2 hours ago");
  expect(items[2]!.getAttribute("data-color")).toBe("index");
  expect(items[2]!.querySelector("svg")).toBeNull();
});

test("its times are in the given locale", () => {
  render(<Bell locale="pt" />);
  expect(panel().querySelector("time")!.textContent).toBe("há 5 minutos");
});

test("without any, it says so", () => {
  render(<Bell notifications={[]} />);
  fireEvent.click(bell());
  expect(panel().querySelector("ul")).toBeNull();
  expect(panel().textContent).toContain("Nothing new.");
});

test("mark as read, mark all as read and clear, each only when given and useful", () => {
  const onRead = vi.fn();
  const onReadAll = vi.fn();
  const onClear = vi.fn();
  const { rerender } = render(<Bell />);
  fireEvent.click(bell());
  expect(panel().querySelectorAll("button")).toHaveLength(0);
  rerender(
    <Bell
      onRead={onRead}
      readLabel="Mark as Read"
      onReadAll={onReadAll}
      readAllLabel="Mark All as Read"
      onClear={onClear}
      clearLabel="Clear"
    />,
  );
  const reads = screen.getAllByRole("button", { name: "Mark as Read" });
  expect(reads).toHaveLength(2);
  expect(reads[0]!.getAttribute("data-variant")).toBe("transparent");
  expect(reads[0]!.hasAttribute("data-square")).toBe(true);
  fireEvent.click(reads[1]!);
  expect(onRead).toHaveBeenCalledWith("3");
  fireEvent.click(screen.getByRole("button", { name: "Mark All as Read" }));
  expect(onReadAll).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(onClear).toHaveBeenCalledOnce();
  const allRead = NOTIFICATIONS.map((each) => ({ ...each, read: true }));
  rerender(
    <Bell
      notifications={allRead}
      onRead={onRead}
      onReadAll={onReadAll}
      readAllLabel="Mark All as Read"
      onClear={onClear}
      clearLabel="Clear"
    />,
  );
  expect(screen.queryByRole("button", { name: "Mark All as Read" })).toBeNull();
  expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
  rerender(<Bell notifications={[]} onClear={onClear} clearLabel="Clear" />);
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
});

test("Escape closes it and gives the focus back to the bell", () => {
  render(<Bell />);
  fireEvent.click(bell());
  fireEvent.keyDown(panel(), { key: "Escape" });
  expect(panel().hasAttribute("data-open")).toBe(false);
  expect(document.activeElement).toBe(bell());
  fireEvent.click(bell());
  fireEvent.keyDown(panel(), { key: "Enter" });
  expect(panel().hasAttribute("data-open")).toBe(true);
});

test("a press outside closes it; a press inside doesn't", () => {
  render(
    <>
      <Bell />
      <p data-outside="">Page</p>
    </>,
  );
  fireEvent.click(bell());
  fireEvent.pointerDown(panel());
  expect(panel().hasAttribute("data-open")).toBe(true);
  fireEvent.pointerDown(document.querySelector("[data-outside]")!);
  expect(panel().hasAttribute("data-open")).toBe(false);
});

test("the focus leaving the bell and its panel closes it; moving between them doesn't", () => {
  render(
    <>
      <Bell />
      <button data-outside="">Elsewhere</button>
    </>,
  );
  fireEvent.click(bell());
  fireEvent.blur(panel(), { relatedTarget: bell() });
  // Nowhere (a press on something that takes no focus, Safari's buttons): the press decides.
  fireEvent.blur(panel());
  expect(panel().hasAttribute("data-open")).toBe(true);
  fireEvent.blur(panel(), { relatedTarget: document.querySelector("[data-outside]") });
  expect(panel().hasAttribute("data-open")).toBe(false);
});

test("its times stay fresh while it is open", () => {
  vi.useRealTimers();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  render(<Bell />);
  // Opened a while after it was drawn, its times are written for the moment it opens.
  vi.setSystemTime(NOW + 60_000);
  fireEvent.click(bell());
  act(() => vi.advanceTimersByTime(0));
  expect(panel().querySelector("time")!.textContent).toBe("6 minutes ago");
  act(() => vi.advanceTimersByTime(60_000));
  expect(panel().querySelector("time")!.textContent).toBe("7 minutes ago");
});

test("its panel sits below, at the bell's end, flipping where there is no room, 16 clear of the screen's edge", () => {
  expect(compiledStyle("notification-bell")).toMatch(/\.panel \{[^}]*position-area: y-end span-x-start/);
  expect(compiledStyle("notification-bell")).toMatch(/\.panel \{[^}]*margin-inline-start: var\(--scale-16\)/);
});

test("its indicator stays small whatever the bell's size, anywhere and in any look (its own part)", () => {
  const { rerender } = render(<Bell size="large" />);
  expect(bell().getAttribute("data-size")).toBe("large");
  expect(bell().querySelector("[data-indicator]")!.getAttribute("data-size")).toBe("small");
  rerender(<Bell indicator={{ size: "medium", color: "red", horizontal: "start", vertical: "start" }} />);
  const indicator = bell().querySelector("[data-indicator]")!;
  expect(indicator.getAttribute("data-size")).toBe("medium");
  expect(indicator.getAttribute("data-color")).toBe("red");
  expect(indicator.getAttribute("data-indicator-horizontal")).toBe("start");
  expect(indicator.getAttribute("data-indicator-vertical")).toBe("start");
});

test("an item's icon is its text's size and never shrinks", () => {
  render(<Bell />);
  fireEvent.click(bell());
  expect(panel().querySelector("[data-bell-item] svg")!.getAttribute("class")).toBeTruthy();
  expect(compiledStyle("notification-bell")).toMatch(/\.icon\) \{[^}]*flex: none/);
});

test("an action removing the focused button keeps the focus in the panel: on the next item's button, else the panel", () => {
  function Live() {
    const [shown, setShown] = useState<BellNotification[]>(NOTIFICATIONS);
    return (
      <Bell
        notifications={shown}
        onRead={(id) => setShown((all) => all.map((each) => (each.id === id ? { ...each, read: true } : each)))}
        readLabel="Mark as Read"
        onReadAll={() => setShown((all) => all.map((each) => ({ ...each, read: true })))}
        readAllLabel="Mark All as Read"
        onClear={() => setShown([])}
        clearLabel="Clear"
      />
    );
  }
  render(<Live />);
  fireEvent.click(bell());
  const [first] = screen.getAllByRole("button", { name: "Mark as Read" });
  first!.focus();
  fireEvent.click(first!);
  // The first item's button is gone: the next unread one's takes the focus.
  const [next] = screen.getAllByRole("button", { name: "Mark as Read" });
  expect(document.activeElement).toBe(next);
  fireEvent.click(next!);
  // None left: the panel itself, so Escape still closes it.
  expect(document.activeElement).toBe(panel());
  fireEvent.keyDown(panel(), { key: "Escape" });
  expect(panel().hasAttribute("data-open")).toBe(false);
  fireEvent.click(bell());
  const clear = screen.getByRole("button", { name: "Clear" });
  clear.focus();
  fireEvent.click(clear);
  expect(document.activeElement).toBe(panel());
});

test("it builds on its button (and so on Box): every base property reaches it and wins", () => {
  buildsOnBox(
    (base) => <Bell {...(base as Partial<NotificationBellProperties>)} />,
    () => bell(),
    // Its icon is the bell, and its indicator its unread count (a part of its own).
    { without: ["as", "icon", "indicator"] },
  );
});

test("its parts build on Box", () => {
  const callbacks = {
    onRead: () => {},
    readLabel: "Read",
    onReadAll: () => {},
    readAllLabel: "Read All",
    onClear: () => {},
    clearLabel: "Clear",
  };
  buildsOnBox(
    (panelPart) => <Bell panel={panelPart} />,
    () => panel(),
    { floating: true },
  );
  buildsOnBox(
    (header) => <Bell header={header} />,
    () => panel().firstElementChild!,
  );
  buildsOnBox(
    // Every base property but an indicator of its own (an indicator holds none).
    (indicator) => <Bell indicator={indicator as NotificationBellProperties["indicator"]} />,
    () => bell().querySelector("[data-indicator]")!,
    { without: ["indicator"] },
  );
  buildsOnBox(
    (list) => <Bell list={list} />,
    () => panel().querySelector("[data-bell-list]")!,
  );
  buildsOnBox(
    (item) => <Bell item={item} />,
    () => panel().querySelector("[data-bell-item]")!,
  );
  buildsOnBox(
    (readButton) => <Bell {...callbacks} readButton={readButton} />,
    () => screen.getAllByLabelText("Read")[0]!,
    { without: ["as"] },
  );
  buildsOnBox(
    (readAllButton) => <Bell {...callbacks} readAllButton={readAllButton} />,
    () => screen.getByLabelText("Read All"),
    { without: ["as"] },
  );
  buildsOnBox(
    (clearButton) => <Bell {...callbacks} clearButton={clearButton} />,
    () => screen.getByLabelText("Clear"),
    { without: ["as"] },
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<Bell variant={undefined} />);
  expect(bell().getAttribute("data-variant")).toBe("outlined");
});

test("filled, its panel fills in its own color, ignoring a background color passed; outlined, it takes it", () => {
  render(<Bell panel={{ variant: "filled", color: "blue", backgroundColor: "background" }} />);
  fireEvent.click(bell());
  expect(panel().hasAttribute("data-background-color")).toBe(false);
  cleanup();
  render(<Bell panel={{ backgroundColor: "red" }} />);
  fireEvent.click(bell());
  expect(panel().getAttribute("data-background-color")).toBe("red");
});
