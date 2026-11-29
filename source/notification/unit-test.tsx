import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useEffect } from "react";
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
  // Every tone is an outlined glass card in its tone's color, pressed for good (the active look); a notification
  // given no tone is plain: index, with no icon.
  expect(screen.getByRole("status").getAttribute("data-color")).toBe("index");
  expect(screen.getByRole("status").getAttribute("data-variant")).toBe("outlined");
  expect(screen.getByRole("status").getAttribute("data-state")).toBe("active");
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

test("each tone keeps its own color and icon; a plain notification is index, with no icon; a color passed wins", () => {
  function Tones() {
    const { notify } = useNotification();
    useEffect(() => {
      notify("Done.", "success");
      notify("Note.", "information");
      notify("Careful.", "warn");
      notify("Just so you know.", "plain");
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

test("keeps at most four, newest last; without a provider, notifying does nothing", () => {
  setUp();
  for (let index = 0; index < 5; index++) fireEvent.click(screen.getByText("info"));
  expect(screen.getAllByRole("status")).toHaveLength(4);
  render(<Trigger />);
  fireEvent.click(screen.getAllByText("save")[1]!);
});

test("its own background is glass", () => {
  const sheet = compile(join(process.cwd(), "source/notification/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\.notification \{[^}]*-webkit-backdrop-filter: blur\(var\(--glass-blur\)\);[^}]*backdrop-filter: blur\(var\(--glass-blur\)\)/,
  );
  // Its nearly opaque background is a default: a passed variant shows its own.
  expect(sheet).not.toMatch(/\.notification \{[^}]*background:/);
  expect(sheet).toMatch(/\.frosted \{[^}]*background: rgb\(var\(--background-color-rgb\) ?\/ ?85%\)/);
});

test("a variant passed to the notifications shows, in place of the glass background", () => {
  const { unmount } = setUp();
  fireEvent.click(screen.getByText("save"));
  expect(screen.getByRole("status").className).toMatch("frosted");
  unmount();
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" variant="filled">
      <Trigger />
    </NotificationProvider>,
  );
  fireEvent.click(screen.getByText("save"));
  expect(screen.getByRole("status").className).not.toMatch("frosted");
});

test("sits at the end of the top by default, or anywhere along each axis; every notification wears the looks given", () => {
  const { rerender } = setUp();
  const region = screen.getByRole("region", { name: "Notifications" });
  expect(region.getAttribute("data-horizontal")).toBe("end");
  expect(region.getAttribute("data-vertical")).toBe("start");
  rerender(
    <NotificationProvider
      label="Notifications"
      dismissLabel="Dismiss"
      horizontal="center"
      vertical="bottom"
      variant="filled"
      corner="circle"
      size="large"
      glass={false}
    >
      <Trigger />
    </NotificationProvider>,
  );
  expect(region.getAttribute("data-horizontal")).toBe("center");
  expect(region.getAttribute("data-vertical")).toBe("bottom");
  fireEvent.click(screen.getByText("save"));
  const notification = screen.getByRole("status");
  expect(notification.getAttribute("data-variant")).toBe("filled");
  expect(notification.getAttribute("data-style-corner")).toBe("circle");
  expect(notification.getAttribute("data-size")).toBe("large");
  expect(notification.getAttribute("data-glass")).toBe("false");
});

test("every position along each axis places the column of notifications", () => {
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
    (container) => container.querySelector('[role="status"]')!,
  );
});

test("its region builds on Box", () => {
  buildsOnBox(
    (region) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" region={region}>
        <Notify />
      </NotificationProvider>
    ),
    (container) => container.querySelector('[aria-label="Notifications"]')!,
  );
});

test("each close button builds on Box (always a button), taking its notification's look first", () => {
  buildsOnBox(
    (closeButton) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" closeButton={closeButton}>
        <Notify />
      </NotificationProvider>
    ),
    (container) => container.querySelector('[aria-label="Dismiss"]')!,
    // A button it stays: it is what dismisses the notification.
    { without: ["as"] },
  );
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" corner="circle" closeButton={{ size: "large" }}>
      <Notify />
    </NotificationProvider>,
  );
  const button = screen.getByRole("button", { name: "Dismiss" });
  expect(button.getAttribute("data-style-corner")).toBe("circle");
  expect(button.getAttribute("data-size")).toBe("large");
});

test("each close button wears its notification's color profile by default: outlined, inherited, active yet pressable", () => {
  setUp();
  fireEvent.click(screen.getByText("fail"));
  const button = screen.getByRole("button", { name: "Dismiss" });
  expect(button.getAttribute("data-variant")).toBe("outlined");
  expect(button.getAttribute("data-color")).toBe("inherit");
  expect(button.getAttribute("data-state")).toBe("active");
  // Chosen, not pressed for good: it still closes its notification.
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

test("each close button is its notification's size (medium by default), unless its part sets one", () => {
  for (const size of [undefined, "small", "medium", "large"]) {
    render(
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" size={size}>
        <Notify />
      </NotificationProvider>,
    );
    const button = screen.getByRole("button", { name: "Dismiss" });
    expect(button.getAttribute("data-size")).toBe(size ?? null);
    expect(button.closest("[role=status], [role=alert]")!.getAttribute("data-size")).toBe(size ?? null);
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

test("each notification is active by default, without the hand cursor (a state passed wins); its region enabled", () => {
  const { container } = render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss">
      <Notify />
    </NotificationProvider>,
  );
  const notification = container.querySelector('[role="status"]')!;
  expect(notification.getAttribute("data-state")).toBe("active");
  expect(notification.getAttribute("data-interactive")).toBe("");
  expect(notification.hasAttribute("data-pressable")).toBe(false);
  cleanup();
  render(
    <NotificationProvider label="Notifications" dismissLabel="Dismiss" state="enabled">
      <Notify />
    </NotificationProvider>,
  );
  expect(screen.getByRole("status").getAttribute("data-state")).toBe("enabled");
  cleanup();
  followsThePointer(
    (region) => (
      <NotificationProvider label="Notifications" dismissLabel="Dismiss" region={region}>
        <Notify />
      </NotificationProvider>
    ),
    (container) => container.querySelector('[aria-label="Notifications"]')!,
  );
});

test("its message is the size's text size, like its icon, in the notification's own text color", () => {
  expect(fontSizes(compiledStyle("notification"), ".message")).toEqual(["var(--current-font-size)"]);
  expect(compiledStyle("notification")).toMatch(/\.message\) \{[^}]*color: inherit/);
});
