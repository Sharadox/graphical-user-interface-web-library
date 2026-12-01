import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Icon } from "@sharadox/icon-web-library/icon";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import { Pagination, paginationRange } from "@sharadox/graphical-user-interface-web-library/pagination";
import type { PaginationProperties } from "@sharadox/graphical-user-interface-web-library/pagination/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("the pages shown: the first and last, the current one's neighbors, an ellipsis for each longer gap", () => {
  expect(paginationRange(1, 5)).toEqual([1, 2, 3, 4, 5]);
  expect(paginationRange(1, 10)).toEqual([1, 2, "ellipsis", 10]);
  expect(paginationRange(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
  // A gap of one page shows that page: an ellipsis would hide nothing.
  expect(paginationRange(4, 10)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
  expect(paginationRange(10, 10)).toEqual([1, "ellipsis", 9, 10]);
  expect(paginationRange(6, 12, { siblings: 2, boundaries: 2 })).toEqual([1, 2, 3, 4, 5, 6, 7, 8, "ellipsis", 11, 12]);
  expect(paginationRange(5, 10, { siblings: 0, boundaries: 0 })).toEqual(["ellipsis", 5, "ellipsis"]);
  expect(paginationRange(2, 3, { siblings: 0, boundaries: 0 })).toEqual([1, 2, 3]);
  // Out of range, it shows the nearest page; with no pages, nothing.
  expect(paginationRange(40, 3)).toEqual([1, 2, 3]);
  expect(paginationRange(1, 0)).toEqual([]);
});

const draw = (properties: Partial<PaginationProperties> = {}) => (
  <Pagination
    label="Pages"
    count={10}
    previousLabel="Previous Page"
    nextLabel="Next Page"
    firstLabel="First Page"
    lastLabel="Last Page"
    {...(properties as object)}
  />
);
const pages = () => screen.getAllByRole("button").filter((each) => /^\d+$/.test(each.textContent!));

test("a navigation landmark named by its label: previous, the pages and next; the current page active and marked", () => {
  const { container } = render(draw({ defaultPage: 5 }));
  const navigation = screen.getByRole("navigation", { name: "Pages" });
  expect(navigation.querySelector("ul")).not.toBeNull();
  expect(navigation.getAttribute("data-compact")).toBe("phone");
  expect(pages().map((each) => each.textContent)).toEqual(["1", "4", "5", "6", "10"]);
  const current = screen.getByRole("button", { name: "5" });
  expect(current.getAttribute("aria-current")).toBe("page");
  expect(current.getAttribute("data-state")).toBe("active");
  expect(current.getAttribute("data-variant")).toBe("outlined");
  expect(screen.getByRole("button", { name: "4" }).getAttribute("aria-current")).toBeNull();
  expect(container.querySelectorAll("[data-part='ellipsis']")).toHaveLength(2);
  expect(container.querySelector("[data-part='ellipsis']")!.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelector("[data-part='status']")!.textContent).toBe("5 / 10");
  const previous = screen.getByRole("button", { name: "Previous Page" });
  expect(previous.querySelector("svg")).not.toBeNull();
  expect(screen.getByRole("button", { name: "Next Page" })).toBeDefined();
  // First and last, shown by default.
  expect(screen.getAllByRole("button")).toHaveLength(9);
});

test("uncontrolled: a page, previous and next move it and tell; previous and next stop at the ends", () => {
  const change = vi.fn();
  render(draw({ count: 3, onChange: change }));
  expect(screen.getByRole("button", { name: "Previous Page" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Next Page" }));
  expect(change).toHaveBeenLastCalledWith(2);
  expect(screen.getByRole("button", { name: "2" }).getAttribute("aria-current")).toBe("page");
  fireEvent.click(screen.getByRole("button", { name: "3" }));
  expect(change).toHaveBeenLastCalledWith(3);
  expect(screen.getByRole("button", { name: "Next Page" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Previous Page" }));
  expect(change).toHaveBeenLastCalledWith(2);
});

test("controlled: it shows the page given, telling the one asked for", () => {
  const change = vi.fn();
  render(draw({ page: 2, onChange: change, pageLabel: (page) => `Page ${page}` }));
  fireEvent.click(screen.getByRole("button", { name: "Page 3" }));
  expect(change).toHaveBeenLastCalledWith(3);
  expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
});

test("first and last buttons (by default), each its own icon; firstAndLast={false} takes them away", () => {
  const change = vi.fn();
  const { rerender } = render(draw({ defaultPage: 5, onChange: change }));
  fireEvent.click(screen.getByRole("button", { name: "Last Page" }));
  expect(change).toHaveBeenLastCalledWith(10);
  expect(screen.getByRole("button", { name: "Last Page" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "First Page" }));
  expect(change).toHaveBeenLastCalledWith(1);
  expect(screen.getByRole("button", { name: "First Page" }).hasAttribute("disabled")).toBe(true);
  // Double chevrons to the start and the end, which the icon turns with the reading direction.
  const drawn = (name: IconName) => render(<Icon name={name} />).container.innerHTML;
  expect(screen.getByRole("button", { name: "First Page" }).querySelector("svg")!.outerHTML).toBe(
    drawn("chevron-double-start"),
  );
  expect(screen.getByRole("button", { name: "Last Page" }).querySelector("svg")!.outerHTML).toBe(
    drawn("chevron-double-end"),
  );
  expect(screen.getByRole("button", { name: "Previous Page" }).querySelector("svg")!.outerHTML).toBe(
    drawn("chevron-start"),
  );
  expect(screen.getByRole("button", { name: "Next Page" }).querySelector("svg")!.outerHTML).toBe(drawn("chevron-end"));
  rerender(draw({ defaultPage: 5, firstAndLast: false }));
  expect(screen.queryByRole("button", { name: "First Page" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Last Page" })).toBeNull();
  // Back on page 1: previous, 1, 2, 10 and next.
  expect(screen.getAllByRole("button")).toHaveLength(5);
});

test("vertical: first up and last down, their own double chevrons (nothing turned)", () => {
  render(draw({ orientation: "vertical" }));
  const drawn = (name: IconName) => render(<Icon name={name} />).container.innerHTML;
  expect(screen.getByRole("button", { name: "First Page" }).querySelector("svg")!.outerHTML).toBe(
    drawn("chevron-double-up"),
  );
  expect(screen.getByRole("button", { name: "Last Page" }).querySelector("svg")!.outerHTML).toBe(
    drawn("chevron-double-down"),
  );
  expect(compiledStyle("pagination")).not.toMatch(/rotate/);
});

test("on a fill, where the chosen state doesn't change the look, the current page is underlined", () => {
  expect(compiledStyle("pagination")).toMatch(
    /\.number\[aria-current\]\) \{[^}]*text-decoration-line: underline;[^}]*text-decoration-color: color-mix\(in srgb, currentcolor calc\(var\(--box-on-fill, 0\) \* 100%\), transparent\)/,
  );
});

test("link mode: every page a link to its address; the ends' links lose theirs", () => {
  render(draw({ page: 1, href: (page) => `/en/articles?page=${page}`, lastLabel: "Last" }));
  expect(screen.getByRole("link", { name: "2" }).getAttribute("href")).toBe("/en/articles?page=2");
  expect(screen.getByRole("link", { name: "1" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: "Next Page" }).getAttribute("href")).toBe("/en/articles?page=2");
  expect(screen.getByRole("link", { name: "Previous Page" }).hasAttribute("href")).toBe(false);
  expect(screen.getByRole("link", { name: "Last" }).getAttribute("href")).toBe("/en/articles?page=10");
});

test("compact always, or never; a status of its own", () => {
  render(draw({ compact: "always", status: (page, count) => `Page ${page} of ${count}` }));
  expect(screen.getByRole("navigation").getAttribute("data-compact")).toBe("always");
  expect(screen.getByText("Page 1 of 10")).toBeDefined();
  cleanup();
  render(draw({ compact: "never" }));
  expect(screen.getByRole("navigation").getAttribute("data-compact")).toBe("never");
});

test("vertical: a column, previous up and next down", () => {
  render(draw({ orientation: "vertical" }));
  const navigation = screen.getByRole("navigation");
  expect(navigation.getAttribute("data-orientation")).toBe("vertical");
  expect(navigation.querySelector("ul")!.getAttribute("data-direction")).toBe("top-to-bottom");
});

test("compact hides the pages (on phones, below 640 pixels, by default) and shows the status; nothing mirrors its icons", () => {
  const sheet = compile(join(process.cwd(), "source/pagination/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\[data-compact=always\][^{]*\.page[^{]*\{[^}]*display: none/);
  expect(sheet).toMatch(/@media \(width < 640px\)[^@]*\[data-compact=phone\][^{]*\.page/);
  expect(sheet).toMatch(/\[data-compact=never\][^{]*\.status[^{]*\{[^}]*display: none/);
  // The relative icons follow the reading direction themselves; mirroring them too would turn them back.
  expect(sheet).not.toMatch(/scaleX|:dir/);
});

test("it builds on Box: every base property reaches the navigation and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw(base as Partial<PaginationProperties>),
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (base) => draw(base as Partial<PaginationProperties>),
    (container) => container.firstElementChild!,
  );
});

test("its parts build on Box, taking its look first; on a fill they take the text on it", () => {
  const labels = { firstLabel: "First", lastLabel: "Last", defaultPage: 5 };
  buildsOnBox(
    (list) => draw({ list }),
    (container) => container.querySelector("[data-part='list']")!,
  );
  buildsOnBox(
    (ellipsisBox) => draw({ ellipsisBox }),
    (container) => container.querySelector("[data-part='ellipsis']")!,
  );
  buildsOnBox(
    (statusBox) => draw({ statusBox }),
    (container) => container.querySelector("[data-part='status']")!,
  );
  for (const [part, name] of [
    ["pageButton", "number"],
    ["previousButton", "previous"],
    ["nextButton", "next"],
    ["firstButton", "first"],
    ["lastButton", "last"],
  ] as const) {
    const find = (container: HTMLElement) =>
      container.querySelectorAll(`button[data-part='${name}']`)[1] ??
      container.querySelector(`button[data-part='${name}']`)!;
    buildsOnBox((look) => draw({ ...labels, [part]: look }), find, { without: ["as"] });
    followsThePointer((look) => draw({ ...labels, [part]: look }), find, { pressable: true });
  }
  render(draw({ variant: "filled", color: "red" }));
  expect(screen.getByRole("navigation").querySelector("ul")!.getAttribute("data-color")).toBe("inherit");
  expect(screen.getByRole("button", { name: "2" }).getAttribute("data-color")).toBe("inherit");
});
