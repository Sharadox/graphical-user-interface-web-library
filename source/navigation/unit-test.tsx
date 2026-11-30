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

test("the bar floats like other floating pieces: outlined foreground, active, on the page's background color", () => {
  setUp();
  const bar = screen.getByRole("banner");
  expect(bar.getAttribute("data-variant")).toBe("outlined");
  expect(bar.getAttribute("data-color")).toBe("foreground");
  expect(bar.getAttribute("data-state")).toBe("active");
  expect(bar.getAttribute("data-background")).toBe("index");
  // Box's background color (until Box knows it, the attribute passes through as it is).
  expect(bar.getAttribute("data-background-color")).toBe("background");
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
  // The phone menu has no background of its own (it wears the bar's look), and no line: it lies under the bar's.
  expect(sheet).not.toMatch(/\.opaque/);
  expect(sheet).toMatch(/\.menu \{[^}]*border-width: 0;/);
  // 16 pixels above and on each side, none below.
  expect(sheet).toMatch(/\.menuPadded \{\s*padding: var\(--scale-16\) var\(--scale-16\) 0;/);
});

test("the phone menu wears the bar's normal background: its variant, color, state, background and its color", () => {
  const { container, unmount } = render(opened({}));
  const menu = menuOf(container);
  expect(looksOf(menu)).toEqual(looksOf(screen.getByRole("banner")));
  expect(looksOf(menu)).toEqual(["outlined", "foreground", "active", "index", "background", null]);
  expect(menu.className).toMatch("straight");
  unmount();
  // The bar's own look reaches it too, and the menu's own wins.
  const again = render(
    opened({
      variant: "filled",
      color: "brand",
      state: "enabled",
      background: "opaque",
      backgroundColor: "red",
      glass: false,
      menu: { color: "blue" },
    }),
  );
  // Filled, its fill is its own color's: the background color passed is ignored.
  expect(looksOf(menuOf(again.container))).toEqual(["filled", "blue", "enabled", "opaque", null, "false"]);
  // On a filled menu, its links take the text on its fill.
  for (const link of menuOf(again.container).querySelectorAll("a"))
    expect(link.getAttribute("data-color")).toBe("inherit");
});

test("a passed variant, corner or padding shows on the bar and the menu, in place of their defaults", () => {
  const { container, unmount } = render(opened({}));
  const bar = screen.getByRole("banner");
  for (const name of ["straight", "padded"]) expect(bar.className).toMatch(name);
  for (const name of ["straight", "menuPadded"]) expect(menuOf(container).className).toMatch(name);
  unmount();
  const again = render(
    opened({ variant: "filled", corner: "circle", padding: 16, menu: { variant: "outlined", padding: 8 } }),
  );
  for (const name of ["straight", "padded"]) expect(screen.getByRole("banner").className).not.toMatch(name);
  expect(screen.getByRole("banner").getAttribute("data-variant")).toBe("filled");
  for (const name of ["straight", "menuPadded"]) expect(menuOf(again.container).className).not.toMatch(name);
  expect(menuOf(again.container).getAttribute("data-variant")).toBe("outlined");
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
const looksOf = (element: Element) =>
  ["data-variant", "data-color", "data-state", "data-background", "data-background-color", "data-glass"].map((name) =>
    element.getAttribute(name),
  );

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
    { floating: true },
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
    { floating: true },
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

test("the bar is active by default without the hand cursor (a state, color or background passed wins)", () => {
  render(draw({}));
  const bar = screen.getByRole("banner");
  expect(bar.getAttribute("data-interactive")).toBe("");
  expect(bar.hasAttribute("data-pressable")).toBe(false);
  cleanup();
  render(draw({ state: "enabled", color: "brand", variant: "transparent", background: "opaque" }));
  const own = screen.getByRole("banner");
  expect([own.getAttribute("data-state"), own.getAttribute("data-color"), own.getAttribute("data-variant")]).toEqual([
    "enabled",
    "brand",
    "transparent",
  ]);
  expect(own.getAttribute("data-background")).toBe("opaque");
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

test("the open menu is active by default, like the bar, without the hand cursor; the layout parts are enabled", () => {
  const { container } = render(opened({}));
  expect(menuOf(container).getAttribute("data-state")).toBe("active");
  expect(menuOf(container).hasAttribute("data-pressable")).toBe(false);
  cleanup();
  const own = render(opened({ menu: { state: "index" } }));
  expect(menuOf(own.container).getAttribute("data-state")).toBe("index");
  cleanup();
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
    // Its height reaches the whole page, for what keeps clear of it (a bottom bar's room, the phone menu).
    const size = () => document.documentElement.style.getPropertyValue("--bar-block-size");
    expect(size()).toBe("96px");
    unmount();
    expect(size()).toBe("");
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
  expect(sheet).toMatch(/\.bar:popover-open \{[^}]*position: fixed;[^}]*inset: 0 0 auto;/);
  // The browser's popover defaults (centered, fit to its content, scrolling) apply to a `popover` element before it is
  // shown too: the bar undoes them itself, so the page's first paint, before the script shows it, is already final
  // (no bar drawn centered and narrow, then stretched).
  const bar = sheet.match(/\n\.bar \{[^}]*\}/)![0];
  for (const reset of [
    "margin: 0;",
    "inline-size: auto;",
    "block-size: auto;",
    "overflow: visible;",
    "inset: 0 auto auto;",
  ])
    expect(bar).toContain(reset);
  expect(sheet).toMatch(/\.room \{[^}]*display: none;/);
  expect(sheet).toMatch(/\.bar:popover-open \+ \.room \{[^}]*display: block;/);
  // Unpadded inline (the wrapper pads it), not the browser's popover padding.
  expect(sheet).toMatch(/\.padded \{[^}]*padding-inline: 0/);
});

test("on a filled bar, what is drawn on it takes the text on its fill; the phone menu is filled alike", () => {
  const { container } = render(opened({ variant: "filled", color: "red" }));
  const bar = container.querySelector("header")!;
  expect(bar.querySelector('a[href="/en/token"]')!.getAttribute("data-color")).toBe("inherit");
  expect(bar.querySelector("nav")!.getAttribute("data-color")).toBe("inherit");
  expect(screen.getByRole("button", { name: "Close the menu" }).getAttribute("data-color")).toBe("inherit");
  const menu = menuOf(container);
  expect([menu.getAttribute("data-variant"), menu.getAttribute("data-color")]).toEqual(["filled", "red"]);
  expect(menu.querySelector('a[href="/en/token"]')!.getAttribute("data-color")).toBe("inherit");
  // Filled in its own color, never the page's background color (its default) nor one passed.
  expect(bar.getAttribute("data-background-color")).toBeNull();
  expect(menu.getAttribute("data-background-color")).toBeNull();
  cleanup();
  const passed = render(opened({ variant: "filled", color: "red", backgroundColor: "green" }));
  expect(passed.container.querySelector("header")!.getAttribute("data-background-color")).toBeNull();
  expect(menuOf(passed.container).getAttribute("data-background-color")).toBeNull();
  cleanup();
  // Outlined, a background color passed is its tint's.
  const outlined = render(opened({ backgroundColor: "green" }));
  expect(outlined.container.querySelector("header")!.getAttribute("data-background-color")).toBe("green");
  expect(menuOf(outlined.container).getAttribute("data-background-color")).toBe("green");
  cleanup();
  // A menu of its own variant: what is on it follows the menu, not the bar.
  const own = render(opened({ variant: "filled", color: "red", menu: { variant: "outlined" } }));
  expect(menuOf(own.container).querySelector('a[href="/en/token"]')!.getAttribute("data-color")).toBe("red");
});

const SHEET = () =>
  compile(join(process.cwd(), "source/navigation/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] })
    .css;
/** What a media query holds in a compiled sheet (every block with that query, joined). */
const media = (sheet: string, query: string) => {
  let held = "";
  for (
    let start = sheet.indexOf(`@media ${query} {`);
    start !== -1;
    start = sheet.indexOf(`@media ${query} {`, start + 1)
  ) {
    let depth = 0;
    for (let index = sheet.indexOf("{", start); index < sheet.length; index++) {
      if (sheet[index] === "{") depth++;
      if (sheet[index] === "}" && --depth === 0) {
        held += sheet.slice(sheet.indexOf("{", start) + 1, index);
        break;
      }
    }
  }
  return held;
};
/** The declarations of the rules whose selector is exactly `selector`, joined (one per line, trimmed). */
const rule = (sheet: string, selector: string) =>
  [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, own]) => own!.trim() === selector)
    .flatMap(([, , body]) => body!.split(";").map((line) => line.trim()))
    .filter(Boolean);

test("the bar sits at the top by default, or at any edge: physical or following the reading direction", () => {
  render(draw({}));
  expect(screen.getByRole("banner").getAttribute("data-position")).toBe("top");
  expect(screen.getByRole("banner").getAttribute("data-edge")).toBe("block-start");
  cleanup();
  const edges = {
    top: "block-start",
    "vertical-start": "block-start",
    bottom: "block-end",
    "vertical-end": "block-end",
    left: "side",
    right: "side",
    "horizontal-start": "side",
    "horizontal-end": "side",
  } as const;
  for (const [position, edge] of Object.entries(edges)) {
    render(draw({ position: position as keyof typeof edges }));
    const bar = screen.getByRole("banner");
    expect([bar.getAttribute("data-position"), bar.getAttribute("data-edge")]).toEqual([position, edge]);
    // A property of the bar's, never an attribute of the element.
    expect(bar.hasAttribute("position")).toBe(false);
    cleanup();
  }
});

test("at the bottom: fixed there, its line on its top edge, the page's room at its end, the menu above it", () => {
  const sheet = SHEET();
  const room = "var(--bar-block-size, var(--bar-height, 64px))";
  expect(rule(sheet, ".bar[data-edge=block-end]")).toEqual(
    expect.arrayContaining([
      "position: fixed",
      "inset: auto 0 0",
      "border-block-start-width: var(--box-border-thickness)",
      "border-block-end-width: 0",
    ]),
  );
  // No room box above the page: the page keeps room at its end instead, and notifications keep clear of it.
  expect(rule(sheet, ".bar[data-edge=block-end] + .room")).toContain("display: none");
  expect(rule(sheet, ":root:has(.bar[data-edge=block-end])")).toEqual([
    `padding-block-end: ${room}`,
    "--bar-inset-block-start: 0px",
    `--bar-inset-block-end: ${room}`,
  ]);
  // Its phone menu opens above it, rising from it.
  expect(rule(sheet, ".bar[data-edge=block-end] ~ .menu")).toEqual(
    expect.arrayContaining([
      `inset: 0 0 ${room}`,
      `max-block-size: calc(100dvh - ${room})`,
      "--presence-translate: 0 var(--scale-8)",
    ]),
  );
  // At the top (and a side bar on a narrow screen), notifications keep clear of its height.
  expect(rule(sheet, ":root:has(.bar[data-edge=block-start])")).toEqual([
    "--bar-inset-block-start: var(--bar-height, 64px)",
  ]);
});

test("at a side, wide: full height, its own width, links stacked, its line on its inner edge, the page beside it", () => {
  const sheet = SHEET();
  const width = "var(--bar-width, 256px)";
  const line = "var(--box-border-thickness)";
  for (const collapse of [640, 960, 1280]) {
    const wide = media(sheet, `(min-width: ${collapse}px)`);
    const side = `.bar[data-collapse="${collapse}"][data-edge=side]`;
    expect(rule(wide, side)).toEqual(
      expect.arrayContaining([
        "position: fixed",
        "inset-block: 0",
        `inline-size: ${width}`,
        "overflow-y: auto",
        "border-block-width: 0",
        "border-inline-width: 0",
      ]),
    );
    expect(rule(wide, `${side} + .room`)).toContain("display: none");
    expect(rule(wide, `${side} > [data-wrapper]`)).toEqual(expect.arrayContaining(["flex-direction: column"]));
    expect(rule(wide, `${side} .list`)).toEqual(
      expect.arrayContaining(["flex-direction: column", "align-items: stretch"]),
    );
    expect(rule(wide, `${side} .actions`)).toContain("margin-block-start: auto");
    // Each side: where it sits, its line on the edge facing the page; logical sides follow the reading direction.
    const at = (position: string) => rule(wide, `.bar[data-collapse="${collapse}"][data-position=${position}]`);
    expect(at("left")).toEqual(["left: 0", "right: auto", `border-right-width: ${line}`]);
    expect(at("right")).toEqual(["right: 0", "left: auto", `border-left-width: ${line}`]);
    expect(at("horizontal-start")).toEqual([
      "inset-inline-start: 0",
      "inset-inline-end: auto",
      `border-inline-end-width: ${line}`,
    ]);
    expect(at("horizontal-end")).toEqual([
      "inset-inline-end: 0",
      "inset-inline-start: auto",
      `border-inline-start-width: ${line}`,
    ]);
    // The page keeps its room on that side, and notifications keep clear of it (left and right swap in Arabic).
    const page = (selector: string) => rule(wide, selector.replace("BAR", `.bar[data-collapse="${collapse}"]`));
    expect(page(":root:has(BAR[data-position=horizontal-start])")).toEqual([
      `padding-inline-start: ${width}`,
      "--bar-inset-block-start: 0px",
      `--bar-inset-inline-start: ${width}`,
    ]);
    expect(page(":root:has(BAR[data-position=horizontal-end])")).toEqual([
      `padding-inline-end: ${width}`,
      "--bar-inset-block-start: 0px",
      `--bar-inset-inline-end: ${width}`,
    ]);
    expect(page(":root:has(BAR[data-position=left])")).toEqual([
      `padding-left: ${width}`,
      "--bar-inset-block-start: 0px",
      `--bar-inset-inline-start: ${width}`,
    ]);
    expect(page(":root:has(BAR[data-position=right])")).toEqual([
      `padding-right: ${width}`,
      "--bar-inset-block-start: 0px",
      `--bar-inset-inline-end: ${width}`,
    ]);
    expect(page(":root:dir(rtl):has(BAR[data-position=left])")).toEqual([
      "--bar-inset-inline-start: 0px",
      `--bar-inset-inline-end: ${width}`,
    ]);
    expect(page(":root:dir(rtl):has(BAR[data-position=right])")).toEqual([
      "--bar-inset-inline-end: 0px",
      `--bar-inset-inline-start: ${width}`,
    ]);
  }
  // Narrower, a side bar is a top bar (its menu button, its room box above the page): nothing of the side outside the
  // wide media queries.
  const outside = sheet.replace(/@media \(min-width: \d+px\) \{(?:[^{}]*\{[^}]*\})*\s*\}/g, "");
  expect(outside).not.toMatch(/data-edge=side|data-position=/);
});

test("the phone menu scrolls when it doesn't fit (a phone held sideways), the page behind it held", () => {
  const sheet = SHEET();
  const room = "var(--bar-block-size, var(--bar-height, 64px))";
  expect(rule(sheet, ".menu")).toEqual(
    expect.arrayContaining([
      `inset: ${room} 0 0`,
      `max-block-size: calc(100dvh - ${room})`,
      "overflow-y: auto",
      "overscroll-behavior: contain",
    ]),
  );
  // Its lists keep their height, so the menu scrolls rather than squeezing them.
  expect(rule(sheet, ".menu > *")).toContain("flex-shrink: 0");
});
