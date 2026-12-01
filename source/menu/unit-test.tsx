import { join } from "node:path";
import { compile } from "sass";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Icon } from "@sharadox/icon-web-library/icon";
import { Menu } from "@sharadox/graphical-user-interface-web-library/menu";
import type { MenuEntry, MenuProperties } from "@sharadox/graphical-user-interface-web-library/menu/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const edit = vi.fn();
const remove = vi.fn();
const ENTRIES: MenuEntry[] = [
  { label: "Edit", icon: "pencil", onSelect: edit },
  { label: "Duplicate", disabled: true },
  { label: "Download", href: "/en/download" },
  { type: "separator" },
  {
    type: "group",
    label: "View",
    items: [
      { label: "Show Hidden", checked: false, onCheckedChange: vi.fn() },
      { label: "Show Sizes", checked: true },
    ],
  },
  { label: "Share", items: [{ label: "Email" }, { label: "Message" }] },
  { label: "Delete", destructive: true, icon: "trash", onSelect: remove },
];
const draw = (properties: Partial<MenuProperties> = {}) => (
  <Menu items={ENTRIES} {...properties}>
    Actions
  </Menu>
);
const trigger = () => screen.getByRole("button", { name: "Actions" });
const items = (menu = screen.getAllByRole("menu")[0]!) =>
  [...menu.querySelectorAll<HTMLElement>("[role^='menuitem']")].filter(
    (each) => each.closest("[role='menu']") === menu,
  );
const press = (key: string, target = document.activeElement!) => fireEvent.keyDown(target, { key });

test("a menu button: it says it opens a menu, closed at first; a press opens the menu and focuses its first item", () => {
  render(draw());
  expect(trigger().getAttribute("aria-haspopup")).toBe("menu");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("menu")).toBeNull();
  // Its chevron shows what it does, in its content, turning while open.
  expect(trigger().querySelector("[data-section='content'] svg")).not.toBeNull();
  fireEvent.click(trigger());
  const menu = screen.getByRole("menu");
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  expect(trigger().getAttribute("aria-controls")).toBe(menu.id);
  expect(menu.getAttribute("aria-labelledby")).toBe(trigger().id);
  expect(trigger().getAttribute("data-state")).toBe("active");
  expect(document.activeElement).toBe(items()[0]);
  expect(menu.getAttribute("popover")).toBe("manual");
  expect(menu.getAttribute("data-state")).toBe("active");
  expect(menu.getAttribute("data-variant")).toBe("outlined");
  expect(menu.getAttribute("data-background-color")).toBe("background");
});

test("its panel floats with opaque transparency by default; false on the panel turns it off", () => {
  render(draw({}));
  fireEvent.click(trigger());
  expect(screen.getByRole("menu").getAttribute("data-opaque-transparency")).toBe("");
  expect(trigger().hasAttribute("data-opaque-transparency")).toBe(false);
  cleanup();
  render(draw({ panel: { opaqueTransparency: false } }));
  fireEvent.click(trigger());
  expect(screen.getByRole("menu").hasAttribute("data-opaque-transparency")).toBe(false);
});

test("its items: actions, links, separators, labelled groups of checkable items, disabled ones, icons, a destructive one", () => {
  render(draw());
  fireEvent.click(trigger());
  const [editItem, duplicate, download, hidden, sizes, share, remove] = items();
  expect(editItem!.getAttribute("role")).toBe("menuitem");
  expect(editItem!.tabIndex).toBe(-1);
  expect(editItem!.getAttribute("data-variant")).toBe("transparent");
  expect(editItem!.querySelector("svg")).not.toBeNull();
  expect(duplicate!.getAttribute("aria-disabled")).toBe("true");
  expect(download!.tagName).toBe("A");
  expect(download!.getAttribute("href")).toBe("/en/download");
  expect(screen.getByRole("separator")).toBeDefined();
  const group = screen.getByRole("group", { name: "View" });
  expect(group.contains(hidden!)).toBe(true);
  expect(hidden!.getAttribute("role")).toBe("menuitemcheckbox");
  expect(hidden!.getAttribute("aria-checked")).toBe("false");
  expect(sizes!.getAttribute("aria-checked")).toBe("true");
  // Checked: the active state and a check.
  expect(sizes!.getAttribute("data-state")).toBe("active");
  expect(sizes!.querySelectorAll("svg")).toHaveLength(1);
  expect(share!.getAttribute("aria-haspopup")).toBe("menu");
  expect(share!.getAttribute("aria-expanded")).toBe("false");
  expect(remove!.getAttribute("data-color")).toBe("error");
  // Every entry sits in a list item with no role of its own.
  for (const item of items()) expect(item.parentElement!.getAttribute("role")).toBe("none");
});

test("the arrows move through the items, wrapping; Home and End jump; a disabled item is reached but does nothing", () => {
  render(draw());
  fireEvent.click(trigger());
  const all = items();
  press("ArrowDown");
  expect(document.activeElement).toBe(all[1]);
  press("Enter");
  expect(screen.getByRole("menu")).toBeDefined();
  press("ArrowUp");
  press("ArrowUp");
  expect(document.activeElement).toBe(all[all.length - 1]);
  press("ArrowDown");
  expect(document.activeElement).toBe(all[0]);
  press("End");
  expect(document.activeElement).toBe(all[all.length - 1]);
  press("Home");
  expect(document.activeElement).toBe(all[0]);
  // Other keys do nothing.
  press("PageDown");
  press("a", trigger());
  expect(document.activeElement).toBe(all[0]);
});

test("typeahead: letters move to the next item starting with them, several typed quickly make a word", () => {
  vi.useFakeTimers();
  render(draw());
  fireEvent.click(trigger());
  const all = items();
  press("d");
  expect(document.activeElement).toBe(all[1]);
  press("d");
  expect(document.activeElement).toBe(all[2]);
  act(() => vi.advanceTimersByTime(600));
  press("s");
  press("h");
  press("a");
  expect(document.activeElement).toBe(all[5]);
  act(() => vi.advanceTimersByTime(600));
  press("x");
  expect(document.activeElement).toBe(all[5]);
  // A key with a modifier is not typed.
  fireEvent.keyDown(document.activeElement!, { key: "d", ctrlKey: true });
  expect(document.activeElement).toBe(all[5]);
});

test("an action runs, closes the menu and gives the focus back to its button", () => {
  render(draw());
  fireEvent.click(trigger());
  press("Enter");
  expect(edit).toHaveBeenCalledOnce();
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger());
  fireEvent.click(trigger());
  press("End");
  press(" ");
  expect(remove).toHaveBeenCalledOnce();
  // An item without an action closes it too.
  fireEvent.click(trigger());
  fireEvent.click(screen.getByRole("menuitem", { name: "Download" }));
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
});

test("a checkable item tells its new state and keeps the menu open; a disabled one does nothing", () => {
  const change = vi.fn();
  const select = vi.fn();
  render(
    <Menu
      items={[
        { label: "Bold", checked: true, onCheckedChange: change },
        { label: "Locked", disabled: true, onSelect: select },
      ]}
    >
      Format
    </Menu>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Format" }));
  fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Bold" }));
  expect(change).toHaveBeenCalledWith(false);
  expect(screen.getByRole("menu")).toBeDefined();
  fireEvent.click(screen.getByRole("menuitem", { name: "Locked" }));
  expect(select).not.toHaveBeenCalled();
  expect(screen.getByRole("menu")).toBeDefined();
});

test("Escape closes it and gives the focus back; Tab closes it and lets the focus go on; a press outside closes it", () => {
  const change = vi.fn();
  render(
    <>
      {draw({ onOpenChange: change })}
      <button>Outside</button>
    </>,
  );
  fireEvent.click(trigger());
  expect(change).toHaveBeenLastCalledWith(true);
  press("Escape");
  expect(change).toHaveBeenLastCalledWith(false);
  expect(document.activeElement).toBe(trigger());
  fireEvent.click(trigger());
  press("Tab");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger());
  fireEvent.pointerDown(screen.getAllByRole("menuitem")[0]!);
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  // A second press on its button closes it.
  fireEvent.click(trigger());
  fireEvent.click(trigger());
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
});

test("from its button, the arrows open it: down on the first item, up on the last", () => {
  render(draw());
  press("ArrowDown", trigger());
  expect(document.activeElement).toBe(items()[0]);
  press("Escape");
  press("ArrowUp", trigger());
  expect(document.activeElement).toBe(items().at(-1));
});

test("a submenu opens with a press or the arrow toward the end, on its first item; the arrow back or Escape closes it", () => {
  render(draw());
  fireEvent.click(trigger());
  // On an item without a submenu, the arrow toward the end does nothing.
  press("ArrowRight");
  expect(screen.getAllByRole("menu")).toHaveLength(1);
  const share = screen.getByRole("menuitem", { name: "Share" });
  share.focus();
  press("ArrowRight");
  expect(share.getAttribute("aria-expanded")).toBe("true");
  // Open, again does nothing; a second press on its item closes it.
  press("ArrowRight", share);
  expect(share.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(share);
  expect(share.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(share);
  const submenu = screen.getAllByRole("menu")[1]!;
  expect(submenu.getAttribute("aria-labelledby")).toBe(share.id);
  expect(document.activeElement).toBe(items(submenu)[0]);
  // Inside it, keys move only through its own items.
  press("ArrowDown");
  expect(document.activeElement).toBe(items(submenu)[1]);
  // Letters too: its own items only (the menu around it ignores the key on its way up).
  press("e");
  expect(document.activeElement).toBe(items(submenu)[0]);
  press("ArrowLeft");
  expect(share.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(share);
  fireEvent.click(share);
  expect(document.activeElement).toBe(items(screen.getAllByRole("menu")[1]!)[0]);
  press("Escape");
  expect(document.activeElement).toBe(share);
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  press("Enter");
  // An item of a submenu closes every menu.
  press("Enter");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger());
});

test("right to left, the arrow toward the end is the left one", () => {
  render(<div dir="rtl">{draw()}</div>);
  fireEvent.click(trigger());
  const share = screen.getByRole("menuitem", { name: "Share" });
  share.focus();
  press("ArrowLeft");
  expect(share.getAttribute("aria-expanded")).toBe("true");
  press("ArrowRight");
  expect(share.getAttribute("aria-expanded")).toBe("false");
  // On the first level, the arrow back does nothing.
  press("ArrowRight");
  expect(share.getAttribute("aria-expanded")).toBe("false");
});

test("the panel's own key handler runs first; preventing a key's default keeps the menu's from it", () => {
  const key = vi.fn((event: { key: string; preventDefault: () => void }) => {
    if (event.key === "End") event.preventDefault();
  });
  render(draw({ panel: { onKeyDown: key } }));
  fireEvent.click(trigger());
  press("ArrowDown");
  expect(key).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(items()[1]);
  press("End");
  expect(document.activeElement).toBe(items()[1]);
});

test("the pointer moving over an item focuses it", () => {
  render(draw());
  fireEvent.click(trigger());
  fireEvent.pointerMove(items()[2]!);
  expect(document.activeElement).toBe(items()[2]);
});

test("a square trigger has no chevron; its placement is any side", () => {
  const { container } = render(
    <Menu items={ENTRIES} square icon="menu" aria-label="More" horizontal="end" vertical="center" />,
  );
  const button = screen.getByRole("button", { name: "More" });
  expect(button.querySelectorAll("svg")).toHaveLength(1);
  const anchor = container.firstElementChild!;
  expect(anchor.getAttribute("data-horizontal")).toBe("end");
  expect(anchor.getAttribute("data-vertical")).toBe("center");
});

test("it builds on Box: every base property reaches its button; its menu takes its variant and look", () => {
  buildsOnBox(
    (base) => draw(base as Partial<MenuProperties>),
    (container) => container.querySelector("[aria-haspopup=menu]")!,
    { without: ["as"] },
  );
  followsThePointer(
    (base) => draw(base as Partial<MenuProperties>),
    (container) => container.querySelector("[aria-haspopup=menu]")!,
    { pressable: true },
  );
  render(draw({ variant: "filled", color: "red", corner: "circle" }));
  fireEvent.click(trigger());
  const menu = screen.getByRole("menu");
  expect(menu.getAttribute("data-variant")).toBe("filled");
  expect(menu.getAttribute("data-color")).toBe("red");
  expect(menu.getAttribute("data-style-corner")).toBe("circle");
  expect(menu.hasAttribute("data-background-color")).toBe(false);
  // On a filled menu, its items take the text on its fill, but a destructive one stays in the error color.
  expect(items()[0]!.getAttribute("data-color")).toBe("inherit");
  expect(items().at(-1)!.getAttribute("data-color")).toBe("error");
});

test("its parts build on Box: the panel, every item, every group label and separator", () => {
  const opened = (look: Partial<MenuProperties>) => {
    const drawn = draw(look);
    return drawn;
  };
  const open = (find: (container: HTMLElement) => Element) => (container: HTMLElement) => {
    if (!screen.queryByRole("menu")) fireEvent.click(screen.getByRole("button", { name: /Actions/ }));
    return find(container);
  };
  buildsOnBox(
    (panel) => opened({ panel }),
    open(() => screen.getByRole("menu")),
    { floating: true },
  );
  buildsOnBox(
    (item) => opened({ item }),
    open(() => items()[0]!),
    { without: ["as"] },
  );
  buildsOnBox(
    (groupLabel) => opened({ groupLabel }),
    open((container) => container.ownerDocument.querySelector("[data-part='group-label']")!),
  );
  buildsOnBox(
    (separator) => opened({ separator }),
    open((container) => container.ownerDocument.querySelector("[data-part='separator']")!),
  );
});

test("its menu sits by its button in the top layer, anywhere around it; a submenu beside its item", () => {
  const sheet = compile(join(process.cwd(), "source/menu/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.panel \{[^}]*position-area: var\(--menu-y\) var\(--menu-x\)/);
  expect(sheet).toMatch(/\.submenu \{[^}]*position-area: x-end span-y-end/);
  expect(sheet).toMatch(/\.anchor\[data-horizontal=start\]\) \{\s*--menu-x: x-start/);
  expect(sheet).toMatch(/\.item\):focus \{[^}]*background: var\(--current-transparent-hover-color\)/);
  expect(sheet).toMatch(/\.open\) \{[^}]*transform: rotate\(180deg\)/);
});

test("filled, its panel fills in its own color, ignoring a background color passed; outlined, it takes it", () => {
  render(draw({ panel: { variant: "filled", color: "blue", backgroundColor: "background" } }));
  fireEvent.click(trigger());
  expect(screen.getByRole("menu").getAttribute("data-color")).toBe("blue");
  expect(screen.getByRole("menu").hasAttribute("data-background-color")).toBe(false);
  cleanup();
  render(draw({ panel: { backgroundColor: "red" } }));
  fireEvent.click(trigger());
  expect(screen.getByRole("menu").getAttribute("data-background-color")).toBe("red");
});

test("a submenu's chevron points to the end, which the icon turns with the reading direction", () => {
  render(draw());
  fireEvent.click(trigger());
  const chevron = screen.getByRole("menuitem", { name: "Share" }).querySelector("svg")!;
  expect(chevron.outerHTML).toBe(
    render(<Icon name="chevron-end" className={chevron.getAttribute("class")!} />).container.innerHTML,
  );
  // Mirroring it too would turn it back.
  const sheet = compile(join(process.cwd(), "source/menu/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/scaleX/);
});
