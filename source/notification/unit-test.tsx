import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { StrictMode, useEffect } from "react";
import { renderToString } from "react-dom/server";
import { NotificationProvider, useNotification } from "@sharadox/graphical-user-interface-web-library/notification";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function Trigger() {
  const { notify } = useNotification();
  return (
    <>
      <button onClick={() => notify("Saved.")}>save</button>
      <button onClick={() => notify("Broken.", "error")}>fail</button>
      <button onClick={() => notify("Heads up.", "information")}>info</button>
      <button onClick={() => notify("Careful.", "warn")}>warn</button>
    </>
  );
}

const setUp = () =>
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" duration={1000}>
      <Trigger />
    </NotificationProvider>,
  );

test("shows each notification in the region, then lets it go after its time", () => {
  setUp();
  fireEvent.click(screen.getByText("save"));
  const region = screen.getByRole("region", { name: "Notifications" });
  expect(region.textContent).toContain("Saved.");
  expect(screen.getByRole("status").textContent).toContain("Saved.");
  // Every tone is an outlined card in its tone's color, active, on the background color's see-through tint; a notification given no tone is
  // plain: index, with no icon.
  expect(screen.getByRole("status").getAttribute("data-color")).toBe("index");
  expect(screen.getByRole("status").getAttribute("data-variant")).toBe("outlined");
  expect(screen.getByRole("status").getAttribute("data-state")).toBe("active");
  expect(screen.getByRole("status").getAttribute("data-background")).toBeNull();
  expect(screen.getByRole("status").getAttribute("data-background-color")).toBe("background");
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(screen.getByRole("status").getAttribute("data-opaque-transparency")).toBe("");
  fireEvent.click(screen.getByText("warn"));
  expect(screen.getAllByRole("status")[1]!.getAttribute("data-color")).toBe("warn");
  act(() => void vi.advanceTimersByTime(1000));
  // Leaving the way it came, then gone.
  expect(screen.getAllByRole("status")[0]!.hasAttribute("data-leaving")).toBe(true);
  act(() => void vi.advanceTimersByTime(400));
  expect(region.textContent).toBe("");
});

test("errors are alerts that stay twice as long; hovering keeps one; the close button removes it", () => {
  setUp();
  fireEvent.click(screen.getByText("fail"));
  act(() => void vi.advanceTimersByTime(1500));
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toContain("Broken.");
  expect(alert.getAttribute("data-color")).toBe("error");
  fireEvent.mouseEnter(alert);
  act(() => void vi.advanceTimersByTime(5000));
  expect(screen.queryByRole("alert")).not.toBeNull();
  fireEvent.mouseLeave(alert);
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  act(() => void vi.advanceTimersByTime(400));
  expect(screen.queryByRole("alert")).toBeNull();
});

test("each role color keeps its own icon; a notification without a color is index, with no icon; a color passed wins", () => {
  function Tones() {
    const { notify } = useNotification();
    useEffect(() => {
      notify("Done.", "success");
      notify("Note.", "information");
      notify("Careful.", "warn");
      notify("Just so you know.");
    }, [notify]);
    return null;
  }
  const { unmount } = render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <Tones />
    </NotificationProvider>,
  );
  const shown = screen.getAllByRole("status");
  expect(shown.map((each) => each.getAttribute("data-color"))).toEqual(["success", "information", "warn", "index"]);
  expect(shown.map((each) => each.querySelectorAll("svg").length)).toEqual([2, 2, 2, 1]);
  unmount();
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" color="brand">
      <Tones />
    </NotificationProvider>,
  );
  expect(screen.getAllByRole("status").map((each) => each.getAttribute("data-color"))).toEqual([
    "brand",
    "brand",
    "brand",
    "brand",
  ]);
});

test("takes any interface color: only the role colors have an icon; only an error is an alert", () => {
  function Colors() {
    const { notify } = useNotification();
    useEffect(() => {
      notify("Red.", "red");
      notify("Brand.", "brand");
      notify("Rainbow.", "rainbow");
      notify("Index.", "index");
    }, [notify]);
    return null;
  }
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <Colors />
    </NotificationProvider>,
  );
  const shown = screen.getAllByRole("status");
  expect(shown.map((each) => each.getAttribute("data-color"))).toEqual(["red", "brand", "rainbow", "index"]);
  // Only the close button's icon: a color without a role has none.
  expect(shown.map((each) => each.querySelectorAll("svg").length)).toEqual([1, 1, 1, 1]);
  expect(screen.queryByRole("alert")).toBeNull();
  cleanup();
  // A name only an object has (not a color with a role) has no icon either.
  function Inherited() {
    const { notify } = useNotification();
    useEffect(() => notify("Odd.", "constructor"), [notify]);
    return null;
  }
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <Inherited />
    </NotificationProvider>,
  );
  expect(screen.getByRole("status").querySelectorAll("svg")).toHaveLength(1);
});

test("every provider's notifications at one position share one stack, one after another; each keeps its looks", () => {
  function Notifies({ message, color }: { message: string; color?: string }) {
    const { notify } = useNotification();
    useEffect(() => notify(message, color), [notify, message, color]);
    return null;
  }
  const { rerender, unmount } = render(
    <>
      <NotificationProvider label="First" dismissLabel="Dismiss">
        <Notifies message="One." color="success" />
      </NotificationProvider>
      <NotificationProvider label="Second" dismissLabel="Dismiss" variant="filled">
        <Notifies message="Two." color="red" />
      </NotificationProvider>
      <NotificationProvider label="Third" dismissLabel="Dismiss" horizontal="start" vertical="end">
        <Notifies message="Three." />
      </NotificationProvider>
    </>,
  );
  const stacks = () => [...document.body.querySelectorAll(":scope > [data-notification-stack]")];
  expect(stacks()).toHaveLength(2);
  const first = screen.getByRole("region", { name: "First" });
  const second = screen.getByRole("region", { name: "Second" });
  const third = screen.getByRole("region", { name: "Third" });
  // One stack at the top end holds both providers' regions, in order; the bottom start one holds the third.
  expect(first.parentElement).toBe(second.parentElement);
  expect([...first.parentElement!.children]).toEqual([first, second]);
  expect(first.parentElement!.getAttribute("data-horizontal")).toBe("end");
  expect(first.parentElement!.getAttribute("data-vertical")).toBe("start");
  expect(third.parentElement).not.toBe(first.parentElement);
  expect(third.parentElement!.getAttribute("data-horizontal")).toBe("start");
  expect(third.parentElement!.getAttribute("data-vertical")).toBe("end");
  expect(screen.getByText("Two.").closest("[role=status]")!.getAttribute("data-variant")).toBe("filled");
  expect(screen.getByText("One.").closest("[role=status]")!.getAttribute("data-variant")).toBe("outlined");
  // Moving a provider moves its region to that position's stack; an emptied stack goes.
  rerender(
    <>
      <NotificationProvider label="First" dismissLabel="Dismiss">
        <Notifies message="One." color="success" />
      </NotificationProvider>
      <NotificationProvider label="Second" dismissLabel="Dismiss" variant="filled" horizontal="start" vertical="end">
        <Notifies message="Two." color="red" />
      </NotificationProvider>
      <NotificationProvider label="Third" dismissLabel="Dismiss" horizontal="start" vertical="end">
        <Notifies message="Three." />
      </NotificationProvider>
    </>,
  );
  expect(stacks()).toHaveLength(2);
  const moved = screen.getByRole("region", { name: "Second" });
  expect(moved.parentElement).toBe(screen.getByRole("region", { name: "Third" }).parentElement);
  rerender(
    <NotificationProvider label="First" dismissLabel="Dismiss" horizontal="center" vertical="center">
      <Notifies message="One." color="success" />
    </NotificationProvider>,
  );
  expect(stacks()).toHaveLength(1);
  expect(stacks()[0]!.getAttribute("data-horizontal")).toBe("center");
  unmount();
  expect(stacks()).toHaveLength(0);
});

test("on the server it draws only the page: its stack is joined on the page", () => {
  const html = renderToString(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <p>Page.</p>
    </NotificationProvider>,
  );
  expect(html).toBe("<p>Page.</p>");
});

test("in strict mode too (joining twice), one stack holds the region, and goes with it", () => {
  const { unmount } = render(
    <StrictMode>
      <NotificationProvider label="Notifications" dismissLabel="Dismiss">
        <Notify />
      </NotificationProvider>
    </StrictMode>,
  );
  const stacks = document.body.querySelectorAll(":scope > [data-notification-stack]");
  expect(stacks).toHaveLength(1);
  // (Strict mode runs the notifying effect twice: two notifications, both in the one stack.)
  expect(screen.getAllByRole("status").every((each) => stacks[0]!.contains(each))).toBe(true);
  unmount();
  expect(document.body.querySelectorAll(":scope > [data-notification-stack]")).toHaveLength(0);
});

test("the stack sits 16 from the page's edges and clear of the site's bar on its edge; notifications 8 apart", () => {
  const sheet = compile(join(process.cwd(), "source/notification/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // Below a bar at the top (the default, `--bar-height` tall), clear of one at the bottom or a side.
  expect(sheet).toMatch(
    /\.stack \{[^}]*position: fixed;[^}]*inset-block-start: calc\(var\(--bar-inset-block-start, var\(--bar-height, 64px\)\) \+ var\(--scale-16\)\);[^}]*inset-block-end: calc\(var\(--bar-inset-block-end, 0px\) \+ var\(--scale-16\)\);[^}]*inset-inline-start: calc\(var\(--bar-inset-inline-start, 0px\) \+ var\(--scale-16\)\);[^}]*inset-inline-end: calc\(var\(--bar-inset-inline-end, 0px\) \+ var\(--scale-16\)\);/,
  );
  expect(sheet).toMatch(/\.stack \{[^}]*display: flex;[^}]*flex-direction: column;[^}]*gap: var\(--scale-8\)/);
  // A region takes no room of its own, so the gap between two providers' notifications stays 8; each notification is
  // as wide as 360, never wider than the screen.
  expect(sheet).toMatch(/\.region\) \{[^}]*display: contents/);
  expect(sheet).toMatch(/\.notification \{[^}]*inline-size: min\(360px, 100%\)/);
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <Notify />
    </NotificationProvider>,
  );
  expect(screen.getByRole("region").getAttribute("data-gap")).toBe("8");
  expect(screen.getByRole("status").getAttribute("data-padding")).toBe("8");
});

test("keeps at most five per stack, whatever their colors or providers: a sixth sends the oldest away", () => {
  function Many({ prefix, colors }: { prefix: string; colors: readonly (string | undefined)[] }) {
    const { notify } = useNotification();
    return (
      <button onClick={() => colors.forEach((color, index) => notify(`${prefix} ${index}.`, color))}>{prefix}</button>
    );
  }
  const { rerender } = render(
    <>
      <NotificationProvider label="First" dismissLabel="Dismiss">
        <Many prefix="A" colors={["success", "error", "information"]} />
      </NotificationProvider>
      <NotificationProvider label="Second" dismissLabel="Dismiss">
        <Many prefix="B" colors={["warn", undefined, "red"]} />
      </NotificationProvider>
      <NotificationProvider label="Elsewhere" dismissLabel="Dismiss" vertical="end">
        <Many prefix="C" colors={["success", "success"]} />
      </NotificationProvider>
    </>,
  );
  const messages = () =>
    [...document.querySelectorAll("[role=status], [role=alert]")].map((each) => each.querySelector("p")!.textContent);
  fireEvent.click(screen.getByText("C"));
  fireEvent.click(screen.getByText("A"));
  fireEvent.click(screen.getByText("B"));
  // Six at the top end: the oldest (A 0.) left; the other stack keeps its own two.
  expect(messages()).toEqual(["A 1.", "A 2.", "B 0.", "B 1.", "B 2.", "C 0.", "C 1."]);
  // Moving a provider to a full stack makes room there too, oldest first.
  rerender(
    <>
      <NotificationProvider label="First" dismissLabel="Dismiss">
        <Many prefix="A" colors={["success", "error", "information"]} />
      </NotificationProvider>
      <NotificationProvider label="Second" dismissLabel="Dismiss">
        <Many prefix="B" colors={["warn", undefined, "red"]} />
      </NotificationProvider>
      <NotificationProvider label="Elsewhere" dismissLabel="Dismiss">
        <Many prefix="C" colors={["success", "success"]} />
      </NotificationProvider>
    </>,
  );
  expect(messages()).toEqual(["A 1.", "A 2.", "B 0.", "B 1.", "B 2."]);
  // Without a provider, notifying does nothing.
  cleanup();
  render(<Trigger />);
  fireEvent.click(screen.getByText("save"));
  expect(screen.queryByRole("status")).toBeNull();
});

test("at the top or the center a new notification comes first, at the bottom last: by time, across providers", () => {
  function Say({ message }: { message: string }) {
    const { notify } = useNotification();
    return <button onClick={() => notify(message)}>{message}</button>;
  }
  const order = () =>
    [...document.querySelectorAll<HTMLElement>("[role=status]")]
      .sort((one, other) => Number(one.style.order) - Number(other.style.order))
      .map((each) => each.querySelector("p")!.textContent);
  for (const [vertical, expected] of [
    ["start", ["Three", "Two", "One"]],
    ["top", ["Three", "Two", "One"]],
    ["center", ["Three", "Two", "One"]],
    ["end", ["One", "Two", "Three"]],
    ["bottom", ["One", "Two", "Three"]],
  ] as const) {
    render(
      <>
        <NotificationProvider label="First" dismissLabel="Dismiss" vertical={vertical}>
          <Say message="One" />
          <Say message="Three" />
        </NotificationProvider>
        <NotificationProvider label="Second" dismissLabel="Dismiss" vertical={vertical}>
          <Say message="Two" />
        </NotificationProvider>
      </>,
    );
    for (const message of ["One", "Two", "Three"]) fireEvent.click(screen.getByText(message));
    expect(order()).toEqual(expected);
    cleanup();
  }
  // Each provider's region holds no box of its own: its notifications line up in the stack itself, so their order is
  // the stack's, whichever provider they came from.
  expect(compiledStyle("notification")).toMatch(/\.region\) \{[^}]*display: contents/);
});

test("kept while the pointer is on it or the keyboard is in it; its whole time starts again once they leave", () => {
  setUp();
  fireEvent.click(screen.getByText("save"));
  const notification = screen.getByRole("status");
  const close = screen.getByRole("button", { name: "Dismiss" });
  fireEvent.mouseEnter(notification);
  act(() => void vi.advanceTimersByTime(5000));
  fireEvent.mouseLeave(notification);
  act(() => void vi.advanceTimersByTime(900));
  expect(notification.hasAttribute("data-leaving")).toBe(false);
  // Focus inside keeps it; moving between its own controls keeps it too.
  fireEvent.focus(close);
  act(() => void vi.advanceTimersByTime(5000));
  expect(notification.hasAttribute("data-leaving")).toBe(false);
  fireEvent.blur(close, { relatedTarget: notification });
  act(() => void vi.advanceTimersByTime(5000));
  expect(notification.hasAttribute("data-leaving")).toBe(false);
  fireEvent.blur(close, { relatedTarget: document.body });
  act(() => void vi.advanceTimersByTime(900));
  expect(notification.hasAttribute("data-leaving")).toBe(false);
  // Still under the pointer when its time comes (it came in under a pointer that hasn't moved): it waits for it to leave.
  const hovered = vi.spyOn(notification, "matches").mockImplementation((selector) => selector === ":hover");
  act(() => void vi.advanceTimersByTime(5000));
  expect(notification.hasAttribute("data-leaving")).toBe(false);
  hovered.mockRestore();
  fireEvent.mouseLeave(notification);
  act(() => void vi.advanceTimersByTime(1000));
  expect(notification.hasAttribute("data-leaving")).toBe(true);
});

test("while any notification is hovered or focused, none on the page leaves; their whole time starts again after", () => {
  function Notifies({ message, color }: { message: string; color?: string }) {
    const { notify } = useNotification();
    useEffect(() => notify(message, color), [notify, message, color]);
    return null;
  }
  render(
    <>
      <NotificationProvider label="First" dismissLabel="Dismiss" duration={1000}>
        <Notifies message="One." />
        <Notifies message="Two." color="error" />
      </NotificationProvider>
      <NotificationProvider label="Elsewhere" dismissLabel="Dismiss" duration={1000} vertical="end">
        <Notifies message="Three." />
      </NotificationProvider>
    </>,
  );
  const card = (message: string) => screen.getByText(message).closest<HTMLElement>("[role]")!;
  const leaving = () => ["One.", "Two.", "Three."].map((message) => card(message).hasAttribute("data-leaving"));
  // The pointer on one keeps every notification, in its stack and in every other.
  fireEvent.mouseEnter(card("One."));
  act(() => void vi.advanceTimersByTime(5000));
  expect(leaving()).toEqual([false, false, false]);
  // The keyboard in another keeps them all too, after the pointer has gone.
  fireEvent.focus(card("Three.").querySelector("button")!);
  fireEvent.mouseLeave(card("One."));
  act(() => void vi.advanceTimersByTime(5000));
  expect(leaving()).toEqual([false, false, false]);
  // Once none is held, each one's whole time starts again (an error's twice as long).
  fireEvent.blur(card("Three.").querySelector("button")!, { relatedTarget: document.body });
  act(() => void vi.advanceTimersByTime(900));
  expect(leaving()).toEqual([false, false, false]);
  act(() => void vi.advanceTimersByTime(100));
  expect(leaving()).toEqual([true, false, true]);
  act(() => void vi.advanceTimersByTime(400));
  expect(screen.queryByText("One.")).toBeNull();
  // Closed while hovered, a notification holds the others no more.
  fireEvent.mouseEnter(card("Two."));
  fireEvent.click(card("Two.").querySelector("button")!);
  act(() => void vi.advanceTimersByTime(400));
  expect(screen.queryByText("Two.")).toBeNull();
  render(
    <NotificationProvider label="Later" dismissLabel="Dismiss" duration={1000}>
      <Notifies message="Four." />
    </NotificationProvider>,
  );
  act(() => void vi.advanceTimersByTime(1000));
  expect(card("Four.").hasAttribute("data-leaving")).toBe(true);
});

test("its background is any outlined active piece's (its tint, under the glass blur): none of its own", () => {
  const sheet = compile(join(process.cwd(), "source/notification/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/background(-color)?:/);
  expect(sheet).not.toMatch(/backdrop-filter/);
  setUp();
  fireEvent.click(screen.getByText("save"));
  expect(screen.getByRole("status").className).not.toMatch("frosted");
});

test("sits at the end of the top by default, or anywhere along each axis; every notification wears the looks given", () => {
  const { rerender } = setUp();
  const stack = () => screen.getByRole("region", { name: "Notifications" }).parentElement!;
  expect(stack().getAttribute("data-horizontal")).toBe("end");
  expect(stack().getAttribute("data-vertical")).toBe("start");
  rerender(
    <NotificationProvider
      label="Notifications"
      dismissLabel="Dismiss"
      horizontal="center"
      vertical="bottom"
      variant="filled"
      corner="circle"
      size={48}
      glass={false}
    >
      <Trigger />
    </NotificationProvider>,
  );
  expect(stack().getAttribute("data-horizontal")).toBe("center");
  expect(stack().getAttribute("data-vertical")).toBe("bottom");
  fireEvent.click(screen.getByText("save"));
  const notification = screen.getByRole("status");
  expect(notification.getAttribute("data-variant")).toBe("filled");
  expect(notification.getAttribute("data-style-corner")).toBe("circle");
  expect(notification.getAttribute("data-size")).toBe("48");
  expect(notification.getAttribute("data-glass")).toBe("false");
});

test("every position along each axis places the stack of notifications", () => {
  const sheet = compile(join(process.cwd(), "source/notification/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  for (const [value, place] of [
    ["start", "start"],
    ["center", "center"],
    ["end", "end"],
  ])
    expect(sheet).toMatch(new RegExp(`\\[data-horizontal=${value}\\]\\)[^{]*\\{\\s*align-items: ${place}`));
  expect(sheet).toMatch(/\[data-vertical=bottom\]\)[^{]*\{\s*justify-content: end/);
  expect(sheet).toMatch(/\[data-vertical=center\]\)[^{]*\{\s*justify-content: center/);
  // The stack's own rule places nothing, so its positions' (zero-weight) rules always apply.
  expect(sheet).not.toMatch(/\.stack \{[^}]*(align-items|justify-content)/);
  // Left and right are fixed sides: they swap with the reading direction's start and end.
  expect(sheet).toMatch(/\[data-horizontal=left\]:dir\(rtl\)[^{]*\{\s*align-items: end/);
});

/** Notifies once, as soon as it is drawn. */
function Notify() {
  const { notify } = useNotification();
  useEffect(() => notify("Saved."), [notify]);
  return null;
}

test("it builds on Box: every base property reaches each notification and wins over its defaults", () => {
  buildsOnBox(
    (base) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" {...base}>
        <Notify />
      </NotificationProvider>
    ),
    () => document.querySelector('[role="status"]')!,
    { floating: true },
  );
});

test("its region builds on Box", () => {
  buildsOnBox(
    (region) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" region={region}>
        <Notify />
      </NotificationProvider>
    ),
    () => document.querySelector('[aria-label="Notifications"]')!,
  );
});

test("each close button builds on Box (always a button), taking its notification's look first", () => {
  buildsOnBox(
    (closeButton) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" closeButton={closeButton}>
        <Notify />
      </NotificationProvider>
    ),
    () => document.querySelector('[aria-label="Dismiss"]')!,
    // A button it stays: it is what dismisses the notification.
    { without: ["as"] },
  );
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" corner="circle" closeButton={{ size: 48 }}>
      <Notify />
    </NotificationProvider>,
  );
  const button = screen.getByRole("button", { name: "Dismiss" });
  expect(button.getAttribute("data-style-corner")).toBe("circle");
  expect(button.getAttribute("data-size")).toBe("48");
});

test("each close button wears its notification's color profile by default: transparent, inherited, index", () => {
  setUp();
  fireEvent.click(screen.getByText("fail"));
  const button = screen.getByRole("button", { name: "Dismiss" });
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect(button.getAttribute("data-color")).toBe("inherit");
  expect(button.getAttribute("data-state")).toBe("index");
  fireEvent.click(button);
  expect(screen.getByRole("alert").hasAttribute("data-leaving")).toBe(true);
  cleanup();
  // A color or state passed to the part wins.
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" closeButton={{ color: "red", state: "index" }}>
      <Notify />
    </NotificationProvider>,
  );
  const own = screen.getByRole("button", { name: "Dismiss" });
  expect(own.getAttribute("data-color")).toBe("red");
  expect(own.getAttribute("data-state")).toBe("index");
  cleanup();
  // A color given to the notifications reaches the button through the part's inheritance.
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" color="green">
      <Notify />
    </NotificationProvider>,
  );
  expect(screen.getByRole("button", { name: "Dismiss" }).getAttribute("data-color")).toBe("green");
});

test("each close button is its notification's size (32 by default), unless its part sets one", () => {
  for (const size of [undefined, 16, 24, 32, 48] as const) {
    render(
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" size={size}>
        <Notify />
      </NotificationProvider>,
    );
    const button = screen.getByRole("button", { name: "Dismiss" });
    expect(button.getAttribute("data-size")).toBe(size === undefined ? null : String(size));
    expect(button.closest("[role=status], [role=alert]")!.getAttribute("data-size")).toBe(
      size === undefined ? null : String(size),
    );
    cleanup();
  }
});

test("a notification comes in with a fade and leaves the same way, backwards, before it goes", () => {
  setUp();
  fireEvent.click(screen.getByText("save"));
  const notification = screen.getByRole("status");
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(notification.hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(notification);
  expect(screen.queryByRole("status")).toBeNull();
  expect(
    compile(join(process.cwd(), "source/notification/index.module.scss"), {
      loadPaths: [join(process.cwd(), "source")],
    }).css,
  ).toMatch(/presence-in/);
});

test("a notification's and its close button's own handlers join the caller's; a prevented close keeps it", () => {
  const enter = vi.fn();
  const leave = vi.fn();
  const ended = vi.fn();
  const click = vi.fn();
  const { unmount } = render(
    <NotificationProvider
      label="Notifications"
      dismissLabel="Dismiss"
      duration={1000}
      onMouseEnter={enter}
      onMouseLeave={leave}
      onAnimationEnd={ended}
      closeButton={{ onClick: click }}
    >
      <Notify />
    </NotificationProvider>,
  );
  const notification = screen.getByRole("status");
  fireEvent.mouseEnter(notification);
  act(() => void vi.advanceTimersByTime(5000));
  expect(notification.hasAttribute("data-leaving")).toBe(false);
  fireEvent.mouseLeave(notification);
  expect([enter, leave].map((handler) => handler.mock.calls.length)).toEqual([1, 1]);
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(click).toHaveBeenCalledOnce();
  expect(notification.hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(notification);
  expect(ended).toHaveBeenCalledOnce();
  expect(screen.queryByRole("status")).toBeNull();
  unmount();
  render(
    <NotificationProvider
      label="Notifications"
      dismissLabel="Dismiss"
      closeButton={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    >
      <Notify />
    </NotificationProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(screen.getByRole("status").hasAttribute("data-leaving")).toBe(false);
});

test("a property passed as undefined keeps its default", () => {
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" variant={undefined}>
      <Notify />
    </NotificationProvider>,
  );
  expect(screen.getByRole("status").getAttribute("data-variant")).toBe("outlined");
});

test("each notification is active by default, on the background color's tint, without the hand cursor (a state, background or background color passed wins); its region enabled", () => {
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <Notify />
    </NotificationProvider>,
  );
  const notification = document.querySelector('[role="status"]')!;
  expect(notification.getAttribute("data-state")).toBe("active");
  expect(notification.getAttribute("data-interactive")).toBe("");
  expect(notification.hasAttribute("data-pressable")).toBe(false);
  cleanup();
  render(
    <NotificationProvider
      label="Notifications"
      dismissLabel="Dismiss"
      state="enabled"
      background="index"
      variant="filled"
      // Filled, it ignores a background color passed: its fill is its own color's, in its color style.
      backgroundColor="background"
    >
      <Notify />
    </NotificationProvider>,
  );
  expect(screen.getByRole("status").getAttribute("data-state")).toBe("enabled");
  expect(screen.getByRole("status").getAttribute("data-background")).toBe("index");
  // A filled notification is filled in its own color.
  expect(screen.getByRole("status").getAttribute("data-background-color")).toBeNull();
  cleanup();
  followsThePointer(
    (region) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" region={region}>
        <Notify />
      </NotificationProvider>
    ),
    () => document.querySelector('[aria-label="Notifications"]')!,
  );
});

test("its message is the size's text size, like its icon, in the notification's own text color", () => {
  expect(fontSizes(compiledStyle("notification"), ".message")).toEqual(["var(--current-font-size)"]);
  expect(compiledStyle("notification")).toMatch(/\.message\) \{[^}]*color: inherit/);
});

test("a filled notification's close button takes the text on its fill, even with the provider's color", () => {
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" variant="filled" color="red">
      <Trigger />
    </NotificationProvider>,
  );
  fireEvent.click(screen.getByText("save"));
  expect(screen.getByRole("button", { name: "Dismiss" }).getAttribute("data-color")).toBe("inherit");
});
