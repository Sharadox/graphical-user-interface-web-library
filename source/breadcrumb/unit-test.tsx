import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Icon } from "@sharadox/icon-web-library/icon";
import { Breadcrumb } from "@sharadox/graphical-user-interface-web-library/breadcrumb";
import type { BreadcrumbProperties } from "@sharadox/graphical-user-interface-web-library/breadcrumb/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const ITEMS = [
  { label: "Home", href: "/en", icon: "user" as const },
  { label: "Account", href: "/en/account" },
  { label: "Security", href: "/en/account/security" },
  { label: "Devices" },
];
const draw = (properties: Partial<BreadcrumbProperties> = {}) => (
  <Breadcrumb label="Breadcrumb" moreLabel="Show Every Page" items={ITEMS} {...properties} />
);

test("a navigation named by its label around an ordered list: links, then the current page marked", () => {
  render(draw());
  const navigation = screen.getByRole("navigation", { name: "Breadcrumb" });
  const list = navigation.querySelector("ol")!;
  expect(list).not.toBeNull();
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  const home = screen.getByRole("link", { name: "Home" });
  expect(home.getAttribute("href")).toBe("/en");
  expect(home.getAttribute("data-variant")).toBe("inline");
  expect(home.querySelector("svg")).not.toBeNull();
  const current = screen.getByText("Devices").closest("[aria-current]")!;
  expect(current.getAttribute("aria-current")).toBe("page");
  expect(current.getAttribute("data-state")).toBe("active");
  expect(current.tagName).toBe("SPAN");
  // A chevron before every item but the first, hidden from screen readers.
  const separators = list.querySelectorAll("[data-part='separator']");
  expect(separators).toHaveLength(3);
  expect(separators[0]!.getAttribute("aria-hidden")).toBe("true");
  // Its chevrons are words in its color, like its crumbs.
  expect(separators[0]!.getAttribute("data-variant")).toBe("inline");
  expect(screen.getAllByRole("listitem")[0]!.querySelector("[data-part='separator']")).toBeNull();
});

test("the current page with an address is a link, still marked and active; an item without one in the middle is text", () => {
  render(draw({ items: [{ label: "Home" }, { label: "Articles", href: "/en/articles" }] }));
  const current = screen.getByRole("link", { name: "Articles" });
  expect(current.getAttribute("aria-current")).toBe("page");
  expect(current.getAttribute("data-state")).toBe("active");
  expect(screen.getByText("Home").closest("a")).toBeNull();
});

test("long: the middle items collapse into a menu of their links, the first and the last ones staying", () => {
  const items = [...ITEMS.slice(0, 3), { label: "Phones", href: "/en/account/security/phones" }, ITEMS[3]!];
  render(draw({ items, maxItems: 4 }));
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  expect(screen.queryByRole("link", { name: "Account" })).toBeNull();
  const more = screen.getByRole("button", { name: "Show Every Page" });
  expect(more.getAttribute("aria-haspopup")).toBe("menu");
  expect(more.getAttribute("data-variant")).toBe("inline");
  expect(more.textContent).toBe("…");
  fireEvent.click(more);
  const links = screen.getAllByRole("menuitem");
  expect(links.map((each) => each.textContent)).toEqual(["Account", "Security"]);
  expect(links[0]!.getAttribute("href")).toBe("/en/account");
  expect(screen.getByRole("link", { name: "Phones" })).toBeDefined();
  cleanup();
  // At its limit, it stays whole.
  render(draw({ maxItems: 4 }));
  expect(screen.queryByRole("button")).toBeNull();
});

test("vertical: a column, its chevrons pointing down", () => {
  render(draw({ orientation: "vertical" }));
  const list = screen.getByRole("navigation").querySelector("ol")!;
  expect(list.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(screen.getByRole("navigation").getAttribute("data-orientation")).toBe("vertical");
});

test("across, its chevrons point to the end, which the icon turns with the reading direction", () => {
  render(draw());
  const separator = screen.getByRole("navigation").querySelector("[data-part='separator'] svg")!;
  expect(separator.outerHTML).toBe(render(<Icon name="chevron-end" />).container.innerHTML);
  // Mirroring them too would turn them back.
  const sheet = compile(join(process.cwd(), "source/breadcrumb/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/scaleX|:dir/);
});

test("it builds on Box: every base property reaches the navigation and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw(base as Partial<BreadcrumbProperties>),
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (base) => draw(base as Partial<BreadcrumbProperties>),
    (container) => container.firstElementChild!,
  );
});

test("its parts build on Box, taking its look first; on a fill they take the text on it", () => {
  const second = (selector: string) => (container: HTMLElement) => container.querySelectorAll(selector)[1]!;
  buildsOnBox(
    (list) => draw({ list }),
    (container) => container.querySelector("[data-part='list']")!,
  );
  buildsOnBox((item) => draw({ item }), second("[data-part='item']"));
  buildsOnBox((separator) => draw({ separator }), second("[data-part='separator']"));
  buildsOnBox((crumb) => draw({ crumb }), second("[data-part='crumb']"), { without: ["as"] });
  buildsOnBox(
    (current) => draw({ current }),
    (container) => container.querySelector("[aria-current]")!,
  );
  followsThePointer((crumb) => draw({ crumb }), second("[data-part='crumb']"), { pressable: true });
  buildsOnBox(
    (moreButton) => draw({ maxItems: 3, moreButton }),
    (container) => container.querySelector("[aria-haspopup='menu']")!,
    { without: ["as"] },
  );
  render(draw({ variant: "filled", color: "red" }));
  expect(screen.getByRole("link", { name: "Account" }).getAttribute("data-color")).toBe("inherit");
});
