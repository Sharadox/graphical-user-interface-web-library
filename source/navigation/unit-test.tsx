import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useEffect } from "react";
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
  expect(links[1]!.getAttribute("data-color")).toBe("foreground");
  expect(links[0]!.getAttribute("data-color")).toBe("index");
  expect(screen.getByRole("link", { name: "Brand" })).toBeDefined();
  expect(screen.getByRole("button", { name: "Action" })).toBeDefined();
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

test("the bar's line runs across the screen, so it has no corners", () => {
  const sheet = compile(join(process.cwd(), "source/navigation/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.bar \{[^}]*border-radius: 0/);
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
  render(draw({ corner: "circle", link: { variant: "outlined" } }));
  const link = screen.getAllByRole("link", { name: "Tokens" })[0]!;
  expect(link.getAttribute("data-style-corner")).toBe("circle");
  expect(link.getAttribute("data-variant")).toBe("outlined");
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

test("the bar and the open menu follow the pointer by default, without the hand cursor; the layout parts too", () => {
  followsThePointer(
    (base) => draw(base),
    (container) => container.querySelector("[data-collapse]")!,
  );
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
