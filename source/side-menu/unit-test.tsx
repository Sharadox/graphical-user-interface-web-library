import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SideMenu } from "@sharadox/graphical-user-interface-web-library/side-menu";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { BAR_SURFACE } from "@sharadox/graphical-user-interface-web-library/bar-surface";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

/** The observers made, each with what it watches, to say which sections are on screen. */
const observers: Array<{
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
  watched: Element[];
  disconnected: boolean;
}> = [];

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      record: (typeof observers)[number];
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        this.record = { callback, options, watched: [], disconnected: false };
        observers.push(this.record);
      }
      observe(element: Element) {
        this.record.watched.push(element);
      }
      unobserve() {}
      disconnect() {
        this.record.disconnected = true;
      }
    },
  );
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") && reduced }));
  reduced = false;
  document.body.innerHTML = "";
  for (const id of ["name", "email", "picture"]) {
    const section = document.createElement("section");
    section.id = id;
    section.scrollIntoView = vi.fn();
    document.body.append(section);
  }
});

let reduced = false;

/** The side menu's observer, watching the sections (a glow and every link have their own). */
const menuObserver = () => observers.findLast((each) => each.watched.some((element) => element.tagName === "SECTION"))!;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const ITEMS = [
  { id: "name", label: "Name", icon: "user" as const },
  { id: "email", label: "Email" },
  { id: "picture", label: "Picture" },
];

/** Says which sections are being read now. */
function reading(...ids: string[]) {
  const observer = menuObserver();
  act(() =>
    observer.callback(
      observer.watched.map(
        (target) => ({ target, isIntersecting: ids.includes(target.id) }) as IntersectionObserverEntry,
      ),
      {} as IntersectionObserver,
    ),
  );
}

const link = (name: string) => screen.getByRole("link", { name });

test("a nav with a list of links to the page's sections, the first marked as read", () => {
  render(<SideMenu label="On This Page" items={ITEMS} />);
  const nav = screen.getByRole("navigation", { name: "On This Page" });
  const list = nav.querySelector("ul")!;
  expect(list.querySelectorAll("li")).toHaveLength(3);
  // Sticky, it floats over the page as it scrolls: transparent, on exactly the bar's surface (one source for both).
  expect(nav.getAttribute("data-variant")).toBe("transparent");
  for (const [name, value] of Object.entries(BAR_SURFACE))
    expect(nav.getAttribute(`data-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`)).toBe(
      value === true ? "" : value,
    );
  // Opaque: the bar's surface's see-through alphas mirrored; its links keep their own.
  expect(nav.getAttribute("data-opaque-transparency")).toBe("");
  expect(link("Name").hasAttribute("data-opaque-transparency")).toBe(false);
  expect(link("Name").getAttribute("href")).toBe("#name");
  expect(link("Name").querySelector("svg")).not.toBeNull();
  expect(link("Name").getAttribute("aria-current")).toBe("location");
  expect(link("Name").getAttribute("data-state")).toBe("active");
  expect(link("Email").hasAttribute("aria-current")).toBe(false);
  expect(link("Email").getAttribute("data-variant")).toBe("transparent");
  expect(link("Email").getAttribute("data-justify")).toBe("start");
});

test("a row on phones and a column from 640 by default; any orientation, per breakpoint", () => {
  const { rerender } = render(<SideMenu label="On This Page" items={ITEMS} />);
  const nav = screen.getByRole("navigation");
  const list = nav.querySelector("ul")!;
  expect(nav.getAttribute("data-orientation")).toBe("horizontal");
  expect(nav.getAttribute("data-orientation-640")).toBe("vertical");
  expect(list.getAttribute("data-direction")).toBe("left-to-right");
  expect(list.getAttribute("data-direction-640")).toBe("top-to-bottom");
  rerender(<SideMenu label="On This Page" items={ITEMS} orientation="vertical" />);
  expect(nav.getAttribute("data-orientation")).toBe("vertical");
  expect(list.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(list.hasAttribute("data-direction-640")).toBe(false);
  const sheet = compiledStyle("side-menu");
  expect(sheet).toMatch(/\.menu \{[^}]*position: sticky/);
  // The bar's glass, from the same source.
  expect(sheet).toMatch(/\.menu \{[^}]*backdrop-filter: blur\(var\(--glass-blur\)\)/);
  expect(sheet).toMatch(/\.menu\[data-orientation=horizontal\] \.list \{[^}]*overflow-x: auto/);
  expect(sheet).toMatch(/@media \(min-width: 640px\)[^@]*\.menu\[data-orientation-640=vertical\] \.list/);
});

test("it marks the first section being read, in the menu's order, and keeps the last one between sections", () => {
  const onCurrentChange = vi.fn();
  render(<SideMenu label="On This Page" items={ITEMS} onCurrentChange={onCurrentChange} />);
  const observer = menuObserver();
  expect(observer.watched.map((each) => each.id)).toEqual(["name", "email", "picture"]);
  expect(observer.options).toEqual({ rootMargin: "0px 0px -50% 0px" });
  reading("picture", "email");
  expect(link("Email").getAttribute("aria-current")).toBe("location");
  expect(link("Name").hasAttribute("aria-current")).toBe(false);
  expect(onCurrentChange).toHaveBeenLastCalledWith("email");
  reading();
  expect(link("Email").getAttribute("aria-current")).toBe("location");
});

test("a section missing from the page is left out; a rootMargin of its own is used", () => {
  document.getElementById("email")!.remove();
  render(<SideMenu label="On This Page" items={ITEMS} rootMargin="-64px 0px 0px 0px" />);
  expect(menuObserver().watched.map((each) => each.id)).toEqual(["name", "picture"]);
  expect(menuObserver().options).toEqual({ rootMargin: "-64px 0px 0px 0px" });
});

test("at the very bottom of the page, the last section is the one being read", () => {
  render(<SideMenu label="On This Page" items={ITEMS} />);
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 2000, configurable: true });
  vi.stubGlobal("innerHeight", 800);
  vi.stubGlobal("scrollY", 1000);
  act(() => window.dispatchEvent(new Event("scroll")));
  expect(link("Name").getAttribute("aria-current")).toBe("location");
  vi.stubGlobal("scrollY", 1200);
  act(() => window.dispatchEvent(new Event("scroll")));
  expect(link("Picture").getAttribute("aria-current")).toBe("location");
});

test("choosing an item glides to its section (even mid-scroll), marks it at once and moves the focus there", () => {
  const replaceState = vi.spyOn(history, "replaceState");
  render(<SideMenu label="On This Page" items={ITEMS} />);
  const picture = document.getElementById("picture")!;
  fireEvent.click(link("Picture"));
  expect(picture.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
  expect(link("Picture").getAttribute("aria-current")).toBe("location");
  expect(replaceState).toHaveBeenCalledWith(history.state, "", "#picture");
  expect(document.activeElement).toBe(picture);
  expect(picture.getAttribute("tabindex")).toBe("-1");
  // Gliding past the others doesn't mark them, nor does where it lands (the section before may still show above it):
  // the chosen one stays marked until the person scrolls themselves.
  reading("email");
  expect(link("Picture").getAttribute("aria-current")).toBe("location");
  act(() => window.dispatchEvent(new Event("scrollend")));
  reading("email", "picture");
  expect(link("Picture").getAttribute("aria-current")).toBe("location");
  act(() => window.dispatchEvent(new Event("wheel")));
  reading("email");
  expect(link("Email").getAttribute("aria-current")).toBe("location");
  // Chosen again mid-glide, it goes to the new one.
  fireEvent.click(link("Name"));
  fireEvent.click(link("Email"));
  expect(document.getElementById("email")!.scrollIntoView).toHaveBeenLastCalledWith({
    behavior: "smooth",
    block: "start",
  });
  replaceState.mockRestore();
});

test("a section that takes focus already keeps its own tabindex", () => {
  const name = document.getElementById("name")!;
  name.tabIndex = 0;
  render(<SideMenu label="On This Page" items={ITEMS} />);
  fireEvent.click(link("Name"));
  expect(name.getAttribute("tabindex")).toBe("0");
});

test("scrolling by hand in any way (wheel, touch, keys, pointer) gives the marking back to reading", () => {
  render(<SideMenu label="On This Page" items={ITEMS} />);
  for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
    fireEvent.click(link("Picture"));
    reading("email");
    expect(link("Picture").getAttribute("aria-current")).toBe("location");
    act(() => window.dispatchEvent(new Event(type)));
    reading("email");
    expect(link("Email").getAttribute("aria-current")).toBe("location");
  }
});

test("with reduced motion it jumps instead of gliding, and the chosen one is marked at once and stays", () => {
  reduced = true;
  render(<SideMenu label="On This Page" items={ITEMS} />);
  fireEvent.click(link("Email"));
  expect(document.getElementById("email")!.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
  expect(link("Email").getAttribute("aria-current")).toBe("location");
  // The jump ends at once; the section before it, still showing above it, is reported after.
  act(() => window.dispatchEvent(new Event("scrollend")));
  reading("name", "email");
  expect(link("Email").getAttribute("aria-current")).toBe("location");
});

test("an item whose section is missing does nothing but mark it", () => {
  document.getElementById("email")!.remove();
  render(<SideMenu label="On This Page" items={ITEMS} />);
  fireEvent.click(link("Email"));
  expect(link("Email").getAttribute("aria-current")).toBe("location");
});

test("in a row, the current item scrolls into the row's view", () => {
  render(<SideMenu label="On This Page" items={ITEMS} orientation="horizontal" />);
  const list = screen.getByRole("navigation").querySelector("ul")!;
  list.scrollBy = vi.fn();
  const rectangle = (left: number, right: number) => ({ left, right }) as DOMRect;
  list.getBoundingClientRect = () => rectangle(0, 300);
  link("Picture").getBoundingClientRect = () => rectangle(350, 450);
  link("Name").getBoundingClientRect = () => rectangle(-120, -20);
  reading("picture");
  expect(list.scrollBy).toHaveBeenLastCalledWith({ left: 150, behavior: "smooth" });
  reduced = true;
  reading("name");
  expect(list.scrollBy).toHaveBeenLastCalledWith({ left: -120, behavior: "auto" });
  link("Email").getBoundingClientRect = () => rectangle(100, 200);
  const calls = vi.mocked(list.scrollBy).mock.calls.length;
  reading("email");
  expect(list.scrollBy).toHaveBeenCalledTimes(calls);
});

test("a click of the caller's runs first; preventing its default keeps the menu where it is", () => {
  const { rerender } = render(<SideMenu label="On This Page" items={ITEMS} item={{ onClick: () => {} }} />);
  fireEvent.click(link("Email"));
  expect(link("Email").getAttribute("aria-current")).toBe("location");
  rerender(<SideMenu label="On This Page" items={ITEMS} item={{ onClick: (event) => event.preventDefault() }} />);
  fireEvent.click(link("Picture"));
  expect(link("Email").getAttribute("aria-current")).toBe("location");
});

test("with no items, an empty list and nothing marked", () => {
  render(<SideMenu label="On This Page" items={[]} />);
  expect(screen.getByRole("navigation").querySelectorAll("li")).toHaveLength(0);
});

test("it stops watching when it goes", () => {
  const { unmount } = render(<SideMenu label="On This Page" items={ITEMS} />);
  unmount();
  expect(menuObserver().disconnected).toBe(true);
});

test("it builds on Box: every base property reaches the nav and wins over its defaults", () => {
  buildsOnBox(
    (base) => <SideMenu label="On This Page" items={ITEMS} {...base} />,
    () => document.querySelector('[aria-label="On This Page"]')!,
  );
});

test("its parts build on Box", () => {
  buildsOnBox(
    (list) => <SideMenu label="On This Page" items={ITEMS} list={list} />,
    () => screen.getByRole("navigation").firstElementChild!,
  );
  buildsOnBox(
    (item) => <SideMenu label="On This Page" items={ITEMS} item={item} />,
    () => document.querySelector('a[href="#email"]')!,
    { without: ["as"] },
  );
});

test("its parts take the menu's color, color style, corner, line, size and glass; their own win", () => {
  render(<SideMenu label="On This Page" items={ITEMS} color="red" size="large" item={{ color: "blue" }} />);
  expect(link("Email").getAttribute("data-color")).toBe("blue");
  expect(link("Email").getAttribute("data-size")).toBe("large");
});

test("a property passed as undefined keeps its default", () => {
  render(<SideMenu label="On This Page" items={ITEMS} color={undefined} />);
  expect(screen.getByRole("navigation").getAttribute("data-color")).toBe("index");
});

test("it is active by default, like the bar (its surface is the bar's), without the hand cursor; a set state stays", () => {
  const { unmount } = render(<SideMenu label="On This Page" items={ITEMS} />);
  const nav = screen.getByRole("navigation");
  expect(nav.getAttribute("data-state")).toBe("active");
  expect(nav.hasAttribute("data-pressable")).toBe(false);
  unmount();
  render(<SideMenu label="On This Page" items={ITEMS} state="enabled" backgroundColor="red" background="none" />);
  const own = screen.getByRole("navigation");
  expect([
    own.getAttribute("data-state"),
    own.getAttribute("data-background-color"),
    own.getAttribute("data-background"),
  ]).toEqual(["enabled", "red", "none"]);
});

test("opaque transparency, on by default while it floats, turns off when passed false", () => {
  render(<SideMenu label="On This Page" items={ITEMS} opaqueTransparency={false} />);
  expect(screen.getByRole("navigation").hasAttribute("data-opaque-transparency")).toBe(false);
});
