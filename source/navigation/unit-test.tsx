import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useEffect } from "react";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { Navigation } from "@sharadox/graphical-user-interface-web-library/navigation";
import type { NavigationProperties } from "@sharadox/graphical-user-interface-web-library/navigation/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const LINKS = [
  { href: "/en/token", label: "Tokens" },
  { href: "/en/component/button", label: "Button", current: true },
];
const setUp = () =>
  render(
    <Navigation
      brand={<a href="/en">Brand</a>}
      label="Main"
      links={LINKS}
      actions={<button type="button">Action</button>}
      menuLabel="Open the menu"
      closeLabel="Close the menu"
    />,
  );

test("a bar with the brand, the links (the current one marked) and the actions", () => {
  setUp();
  const bar = screen.getByRole("banner");
  expect(bar.getAttribute("data-collapse")).toBe("960");
  const navigation = screen.getByRole("navigation", { name: "Main" });
  const links = [...navigation.querySelectorAll("a")];
  expect(links.map((link) => link.textContent)).toEqual(["Tokens", "Button"]);
  expect(links[1]!.getAttribute("aria-current")).toBe("page");
  // Every link is transparent index; the current one is chosen: the same variant, active, still taking clicks.
  for (const link of links) {
    expect(link.getAttribute("data-variant")).toBe("transparent");
    expect(link.getAttribute("data-color")).toBe("index");
  }
  expect(links[1]!.getAttribute("data-state")).toBe("active");
  expect(links[0]!.getAttribute("data-state")).toBe("index");
  const toggle = bar.querySelector("[data-menu-toggle]")!;
  expect(toggle.getAttribute("data-variant")).toBe("transparent");
  expect(toggle.getAttribute("data-color")).toBe("index");
  expect(screen.getByRole("link", { name: "Brand" })).toBeDefined();
  expect(screen.getByRole("button", { name: "Action" })).toBeDefined();
});

test("buttons among the actions are transparent too, in the bar and the phone menu, unless they say otherwise", () => {
  render(
    <Navigation
      brand={<Button href="/en">Brand</Button>}
      label="Main"
      links={LINKS}
      actions={
        <>
          <Button>Sign In</Button>
          <Button variant="filled">Book</Button>
        </>
      }
      menuLabel="Open the menu"
      closeLabel="Close the menu"
    />,
  );
  const variant = (name: string) =>
    screen.getAllByRole("button", { name }).map((button) => button.getAttribute("data-variant"));
  expect(variant("Sign In")).toEqual(["transparent"]);
  expect(variant("Book")).toEqual(["filled"]);
  // The brand is not an action: a button there keeps the button's own default.
  expect(screen.getByRole("link", { name: "Brand" }).getAttribute("data-variant")).toBe("outlined");
  fireEvent.click(screen.getByRole("button", { name: "Open the menu" }));
  expect(variant("Sign In")).toEqual(["transparent", "transparent"]);
  // A button outside the bar keeps the button's own default.
  cleanup();
  render(<Button>Alone</Button>);
  expect(screen.getByRole("button", { name: "Alone" }).getAttribute("data-variant")).toBe("outlined");
});

test("its wrapper keeps the page's room on each side but none above and below: the bar pads itself", () => {
  const { container, unmount } = render(draw({}));
  expect(container.querySelector("[data-wrapper]")!.className).toMatch("barWrapper");
  unmount();
  // A padding passed to the wrapper shows instead.
  const again = render(draw({ wrapper: { padding: 8 } }));
  expect(again.container.querySelector("[data-wrapper]")!.className).not.toMatch("barWrapper");
  const sheet = compile(join(process.cwd(), "source/navigation/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.bar > \.barWrapper \{\s*padding-block: 0;/);
});

test("on phones a button opens a menu with the links and the actions, and anything tapped in it closes it", () => {
  setUp();
  const toggle = screen.getByRole("button", { name: "Open the menu" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(toggle.getAttribute("aria-label")).toBe("Close the menu");
  expect(menu.getAttribute("aria-label")).toBe("Main");
  expect([...menu.querySelectorAll("a")].map((link) => link.textContent)).toEqual(["Tokens", "Button"]);
  expect(menu.textContent).toContain("Action");
  fireEvent.click(menu.querySelector("a")!);
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(gone(document.getElementById(toggle.getAttribute("aria-controls")!))).toBe(true);
});

test("collapses at a chosen breakpoint; without actions there is nothing beside the links", () => {
  render(
    <Navigation
      brand="B"
      label="Main"
      links={LINKS}
      menuLabel="Menu"
      closeLabel="Close"
      collapse={640}
      className="custom"
    />,
  );
  const bar = screen.getByRole("banner");
  expect(bar.getAttribute("data-collapse")).toBe("640");
  expect(bar.className).toContain("custom");
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  expect(document.querySelector("[data-menu-actions]")).toBeNull();
});

test("the bar spans the screen (its line from edge to edge); its content sits in a wrapper", () => {
  setUp();
  const bar = screen.getByRole("banner");
  expect(bar.hasAttribute("data-wrapper")).toBe(false);
  const wrapper = bar.firstElementChild!;
  expect(wrapper.getAttribute("data-wrapper")).toBe("");
  expect(wrapper.contains(screen.getByRole("navigation", { name: "Main" }))).toBe(true);
});

test("the bar is a box like any other: outlined foreground, enabled, opaque, its line only where it meets the page", () => {
  setUp();
  const bar = screen.getByRole("banner");
  expect(bar.getAttribute("data-variant")).toBe("outlined");
  expect(bar.getAttribute("data-color")).toBe("foreground");
  expect(bar.getAttribute("data-state")).toBe("enabled");
  expect(bar.getAttribute("data-background")).toBe("opaque");
  // Its parts keep their own defaults: the bar's color is only its own.
  for (const link of screen.getByRole("navigation", { name: "Main" }).querySelectorAll("a"))
    expect(link.getAttribute("data-color")).toBe("index");
  const sheet = compile(join(process.cwd(), "source/navigation/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // No look of its own (its variant's background, line and tint are every box's): only its line is cut to the edge
  // it shares with the page, under it, whatever its variant.
  expect(sheet).not.toMatch(/\.lined/);
  expect(sheet).not.toMatch(/\.bar \{[^}]*(background:|padding|border-block-end)/);
  expect(sheet).toMatch(/\.bar \{[^}]*border-block-start-width: 0;[^}]*border-inline-width: 0;/);
  expect(sheet).toMatch(/\.straight \{[^}]*border-radius: 0/);
  expect(sheet).toMatch(/\.padded \{[^}]*padding-block: var\(--scale-8\)/);
  expect(sheet).not.toMatch(/\.menu \{[^}]*(background:|padding)/);
  expect(sheet).toMatch(/\.opaque \{[^}]*background: var\(--background-color\)/);
  expect(sheet).toMatch(/\.menuPadded \{[^}]*padding: /);
});

test("a passed variant, corner or padding shows on the bar and the menu, in place of their defaults", () => {
  const { container, unmount } = render(opened({}));
  const bar = screen.getByRole("banner");
  for (const name of ["straight", "padded"]) expect(bar.className).toMatch(name);
  for (const name of ["opaque", "menuPadded"]) expect(menuOf(container).className).toMatch(name);
  unmount();
  const again = render(
    opened({ variant: "filled", corner: "circle", padding: 16, menu: { variant: "outlined", padding: 8 } }),
  );
  for (const name of ["straight", "padded"]) expect(screen.getByRole("banner").className).not.toMatch(name);
  expect(screen.getByRole("banner").getAttribute("data-variant")).toBe("filled");
  for (const name of ["opaque", "menuPadded"]) expect(menuOf(again.container).className).not.toMatch(name);
});

const draw = (parts: Partial<NavigationProperties>) => (
  <Navigation
    brand={<a href="/en">Brand</a>}
    label="Main"
    links={LINKS}
    actions={<button type="button">Action</button>}
    menuLabel="Open the menu"
    closeLabel="Close the menu"
    {...parts}
  />
);
/** Draws it with its phone menu open. */
const opened = (parts: Partial<NavigationProperties>) => {
  function Opened() {
    useEffect(() => document.querySelector<HTMLElement>("[data-menu-toggle]")!.click(), []);
    return draw(parts);
  }
  return <Opened />;
};
const menuOf = (container: HTMLElement) => container.querySelector("[data-lenis-prevent]")!;

test("the bar's links, actions and menu button are medium, the phone menu's links too, unless a size is passed", () => {
  const { container, unmount } = render(opened({}));
  const navigation = container.querySelector("[data-wrapper] > nav")!;
  for (const link of navigation.querySelectorAll("a")) expect(link.getAttribute("data-size")).toBe("medium");
  expect(container.querySelector("[data-wrapper] > :nth-child(3)")!.getAttribute("data-size")).toBe("medium");
  expect(container.querySelector("[data-menu-toggle]")!.getAttribute("data-size")).toBe("medium");
  for (const link of menuOf(container).querySelectorAll("a")) expect(link.getAttribute("data-size")).toBe("medium");
  unmount();
  const again = render(draw({ size: "small", actionsBox: { size: "large" } }));
  for (const link of screen.getByRole("navigation", { name: "Main" }).querySelectorAll("a"))
    expect(link.getAttribute("data-size")).toBe("small");
  expect(again.container.querySelector("[data-wrapper] > :nth-child(3)")!.getAttribute("data-size")).toBe("large");
  expect(again.container.querySelector("[data-menu-toggle]")!.getAttribute("data-size")).toBe("small");
});

test("it builds on Box: every base property reaches its bar and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw(base),
    (container) => container.querySelector("[data-collapse]")!,
  );
});

test("each of its parts builds on Box, taking the bar's look first", () => {
  buildsOnBox(
    (wrapper) => draw({ wrapper }),
    (container) => container.querySelector("[data-wrapper]")!,
  );
  buildsOnBox(
    (brandBox) => draw({ brandBox }),
    (container) => container.querySelector("[data-wrapper] > *")!,
  );
  buildsOnBox(
    (list) => draw({ list }),
    (container) => container.querySelector("[data-wrapper] > :nth-child(2)")!,
  );
  buildsOnBox(
    (actionsBox) => draw({ actionsBox }),
    (container) => container.querySelector("[data-wrapper] > :nth-child(3)")!,
  );
  buildsOnBox(
    (menu) => opened({ menu }),
    (container) => menuOf(container),
  );
  buildsOnBox(
    (menuList) => opened({ menuList }),
    (container) => menuOf(container).firstElementChild!,
  );
  buildsOnBox(
    (menuActionsBox) => opened({ menuActionsBox }),
    (container) => container.querySelector("[data-menu-actions]")!,
  );
  render(draw({ color: "red", list: { size: "large" } }));
  const list = screen.getByRole("navigation", { name: "Main" });
  expect(list.getAttribute("data-color")).toBe("red");
  expect(list.getAttribute("data-size")).toBe("large");
});

test("its menu button and each link build on Box (a button, links), taking the bar's look first", () => {
  buildsOnBox(
    (menuButton) => draw({ menuButton }),
    (container) => container.querySelector("[data-menu-toggle]")!,
    // A button it stays: it is what opens the menu.
    { without: ["as"] },
  );
  buildsOnBox(
    (link) => draw({ link }),
    (container) => container.querySelector('nav a[href="/en/token"]')!,
    // A link it stays: it leads to its page.
    { without: ["as"] },
  );
  render(draw({ corner: "circle", link: { variant: "filled" } }));
  const link = screen.getAllByRole("link", { name: "Tokens" })[0]!;
  expect(link.getAttribute("data-style-corner")).toBe("circle");
  expect(link.getAttribute("data-variant")).toBe("filled");
});

test("the phone menu comes in with a fade and leaves the same way, backwards", () => {
  setUp();
  fireEvent.click(screen.getByRole("button", { name: "Open the menu" }));
  const toggle = screen.getByRole("button", { name: "Close the menu" });
  const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;
  fireEvent.click(toggle);
  expect(menu.hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(menu);
  expect(menu.isConnected).toBe(false);
  expect(
    compile(join(process.cwd(), "source/navigation/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] })
      .css,
  ).toMatch(/presence-in/);
});

test("its bar's, menu button's and menu's own handlers join the caller's", () => {
  const capture = vi.fn();
  const toggled = vi.fn();
  const menuCapture = vi.fn();
  const ended = vi.fn();
  render(
    draw({
      onClickCapture: capture,
      menuButton: { onClick: toggled },
      menu: { onClickCapture: menuCapture, onAnimationEnd: ended },
    }),
  );
  const toggle = screen.getByRole("button", { name: "Open the menu" });
  fireEvent.click(toggle);
  expect(toggled).toHaveBeenCalledOnce();
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  // A link tapped in the bar: the caller hears it, and the menu still closes.
  fireEvent.click(screen.getByRole("banner").querySelector("a[href='/en/token']")!);
  expect(capture).toHaveBeenCalled();
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;
  fireEvent.click(menu.querySelector("a")!);
  expect(menuCapture).toHaveBeenCalledOnce();
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.animationEnd(menu);
  expect(ended).toHaveBeenCalledOnce();
  expect(menu.isConnected).toBe(false);
});

test("a prevented click on its menu button opens nothing", () => {
  render(draw({ menuButton: { onClick: (event: { preventDefault: () => void }) => event.preventDefault() } }));
  const toggle = screen.getByRole("button", { name: "Open the menu" });
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
});

test("a property passed as undefined keeps its default", () => {
  render(draw({ as: undefined }));
  expect(screen.getByRole("banner").tagName).toBe("HEADER");
});

test("the bar is enabled by default without the hand cursor (a state, color or background passed wins)", () => {
  render(draw({}));
  const bar = screen.getByRole("banner");
  expect(bar.getAttribute("data-interactive")).toBe("");
  expect(bar.hasAttribute("data-pressable")).toBe(false);
  cleanup();
  render(draw({ state: "active", color: "brand", variant: "transparent", background: "index" }));
  const own = screen.getByRole("banner");
  expect([own.getAttribute("data-state"), own.getAttribute("data-color"), own.getAttribute("data-variant")]).toEqual([
    "active",
    "brand",
    "transparent",
  ]);
  expect(own.getAttribute("data-background")).toBe("index");
});

test("opening the phone menu keeps the page's scrollbar's room, so nothing behind it moves", () => {
  const root = document.documentElement;
  const width = (inner: number, client: number) => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: inner });
    Object.defineProperty(root, "clientWidth", { configurable: true, value: client });
  };
  const gutter = () => root.style.getPropertyValue("scrollbar-gutter");
  // A page with a scrollbar: its room stays while the page is held still, and goes back with the menu.
  width(1024, 1009);
  render(draw({}));
  const toggle = screen.getByRole("button", { name: "Open the menu" });
  fireEvent.click(toggle);
  expect(root.style.overflow).toBe("hidden");
  expect(gutter()).toBe("stable");
  fireEvent.click(toggle);
  expect(root.style.overflow).toBe("");
  expect(gutter()).toBe("");
  cleanup();
  // A page's own gutter is kept as it was.
  root.style.setProperty("scrollbar-gutter", "stable both-edges");
  render(draw({}));
  fireEvent.click(screen.getByRole("button", { name: "Open the menu" }));
  expect(gutter()).toBe("stable both-edges");
  fireEvent.click(screen.getByRole("button", { name: "Close the menu" }));
  expect(gutter()).toBe("stable both-edges");
  root.style.removeProperty("scrollbar-gutter");
  cleanup();
  // A page without a scrollbar (or one drawn over it): no room to keep.
  width(1024, 1024);
  render(draw({}));
  fireEvent.click(screen.getByRole("button", { name: "Open the menu" }));
  expect(gutter()).toBe("");
  cleanup();
  Reflect.deleteProperty(root, "clientWidth");
});

test("the open menu is enabled by default (nothing presses it), without the hand cursor; the layout parts too", () => {
  followsThePointer(
    (menu) => opened({ menu }),
    (container) => menuOf(container),
  );
  followsThePointer(
    (wrapper) => draw({ wrapper }),
    (container) => container.querySelector("[data-wrapper]")!,
  );
  followsThePointer(
    (brandBox) => draw({ brandBox }),
    (container) => container.querySelector("[data-wrapper] > *")!,
  );
  followsThePointer(
    (list) => draw({ list }),
    (container) => container.querySelector("[data-wrapper] > :nth-child(2)")!,
  );
  followsThePointer(
    (actionsBox) => draw({ actionsBox }),
    (container) => container.querySelector("[data-wrapper] > :nth-child(3)")!,
  );
  followsThePointer(
    (menuList) => opened({ menuList }),
    (container) => menuOf(container).firstElementChild!,
  );
  followsThePointer(
    (menuActionsBox) => opened({ menuActionsBox }),
    (container) => container.querySelector("[data-menu-actions]")!,
  );
});

/** happy-dom has no popover: shown and hidden as a browser would, counted. */
function stubPopover() {
  const show = vi.fn(function (this: HTMLElement) {
    this.setAttribute("data-popover-open", "");
  });
  const hide = vi.fn(function (this: HTMLElement) {
    this.removeAttribute("data-popover-open");
  });
  HTMLElement.prototype.showPopover = show;
  HTMLElement.prototype.hidePopover = hide;
  return { show, hide };
}

test("the bar sits in the top layer above every floating panel, its room in the page kept for it", () => {
  const { show, hide } = stubPopover();
  let height = 72;
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => height);
  const observers: ResizeObserverCallback[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  try {
    const { unmount } = setUp();
    const bar = screen.getByRole("banner");
    expect(bar.getAttribute("popover")).toBe("manual");
    expect(show.mock.contexts).toEqual([bar]);
    // Floating panels opened after it bring it back above them.
    expect(bar.hasAttribute("data-above-floating")).toBe(true);
    // Out of the page's flow in the top layer, its room stays, hidden from assistive technology, as tall as it.
    const room = bar.nextElementSibling as HTMLElement;
    expect(room.getAttribute("aria-hidden")).toBe("true");
    expect(room.style.blockSize).toBe("72px");
    height = 96;
    observers[0]!([], {} as ResizeObserver);
    expect(room.style.blockSize).toBe("96px");
    unmount();
    expect(hide.mock.contexts).toEqual([bar]);
    expect(bar.hasAttribute("data-above-floating")).toBe(false);
    // A bar already gone from the page isn't hidden again.
    const again = setUp();
    Object.defineProperty(screen.getByRole("banner"), "isConnected", { configurable: true, get: () => false });
    again.unmount();
    expect(hide).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  }
});

test("without the Popover API, the bar stays sticky in the page, raised by nothing", () => {
  const { unmount } = setUp();
  const bar = screen.getByRole("banner");
  expect(bar.hasAttribute("data-above-floating")).toBe(false);
  expect((bar.nextElementSibling as HTMLElement).style.blockSize).toBe("");
  unmount();
});

test("its style: fixed at the top in the top layer, over the browser's popover defaults; its room only then", () => {
  const sheet = compile(join(process.cwd(), "source/navigation/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.bar:popover-open \{[^}]*position: fixed;[^}]*inset: 0 0 auto;[^}]*margin: 0;/);
  expect(sheet).toMatch(/\.bar:popover-open \{[^}]*overflow: visible;/);
  expect(sheet).toMatch(/\.room \{[^}]*display: none;/);
  expect(sheet).toMatch(/\.bar:popover-open \+ \.room \{[^}]*display: block;/);
  // Unpadded inline (the wrapper pads it), not the browser's popover padding.
  expect(sheet).toMatch(/\.padded \{[^}]*padding-inline: 0/);
});

test("on a filled bar, what is drawn on it takes the text on its fill; the phone menu keeps the bar's color", () => {
  const { container } = render(opened({ variant: "filled", color: "red" }));
  const bar = container.querySelector("header")!;
  expect(bar.querySelector('a[href="/en/token"]')!.getAttribute("data-color")).toBe("inherit");
  expect(bar.querySelector("nav")!.getAttribute("data-color")).toBe("inherit");
  expect(screen.getByRole("button", { name: "Close the menu" }).getAttribute("data-color")).toBe("inherit");
  const menu = menuOf(container);
  expect(menu.getAttribute("data-color")).toBe("red");
  expect(menu.querySelector('a[href="/en/token"]')!.getAttribute("data-color")).toBe("red");
});
