import { ICON_PATHS } from "@sharadox/icon-web-library/icon-path";
import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Table, compareValues } from "@sharadox/graphical-user-interface-web-library/table";
import type { TableColumn, TableProperties } from "@sharadox/graphical-user-interface-web-library/table/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

interface Person {
  id: string;
  name: string;
  age: number;
  city?: string;
}
const PEOPLE: Person[] = [
  { id: "ana", name: "Ana", age: 34, city: "Faro" },
  { id: "rui", name: "Rui", age: 9, city: "Lagos" },
  { id: "eva", name: "Eva", age: 21 },
];
const COLUMNS: TableColumn<Person>[] = [
  { key: "name", header: "Name", rowHeader: true, sortable: true, footer: "Total" },
  { key: "age", header: "Age", sortable: true, align: "end", footer: "64" },
  { key: "city", header: "City", cell: (person) => person.city ?? "—" },
];
const draw = (properties: Partial<TableProperties<Person>> = {}) => (
  <Table caption="People" columns={COLUMNS} rows={PEOPLE} {...properties} />
);
const column = (index: number) =>
  [...screen.getByRole("table").querySelectorAll("tbody tr")].map((row) => row.children[index]!.textContent);

test("values compare as numbers, dates, or words with their numbers in order; empty ones last", () => {
  expect(compareValues(2, 10)).toBeLessThan(0);
  expect(compareValues(new Date(2026, 1, 1), new Date(2025, 1, 1))).toBeGreaterThan(0);
  expect(compareValues("item 2", "item 10")).toBeLessThan(0);
  expect(compareValues(undefined, "a")).toBeGreaterThan(0);
  expect(compareValues("a", null)).toBeLessThan(0);
  expect(compareValues(undefined, null)).toBe(0);
});

test("a semantic table: its caption, a header row of column headers, a body of rows, a footer", () => {
  const { container } = render(draw());
  const table = screen.getByRole("table", { name: "People" });
  expect(table.tagName).toBe("TABLE");
  expect(table.querySelector("caption")!.textContent).toBe("People");
  expect(table.querySelector("thead")).not.toBeNull();
  expect(table.querySelector("tbody")).not.toBeNull();
  expect(table.querySelector("tfoot")!.textContent).toBe("Total64");
  const headers = screen.getAllByRole("columnheader");
  expect(headers.map((each) => each.getAttribute("scope"))).toEqual(["col", "col", "col"]);
  // A row header names each row.
  expect(screen.getAllByRole("rowheader").map((each) => each.textContent)).toEqual(["Ana", "Rui", "Eva"]);
  expect(screen.getAllByRole("rowheader")[0]!.getAttribute("scope")).toBe("row");
  expect(column(2)).toEqual(["Faro", "Lagos", "—"]);
  // Its own alignment per column.
  expect(screen.getAllByRole("cell")[0]!.getAttribute("data-text-align")).toBe("end");
  // The whole: a box around the table that scrolls across on narrow screens, outlined in index; sticky header.
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-variant")).toBe("outlined");
  expect(box.getAttribute("data-color")).toBe("index");
  expect(box.hasAttribute("data-sticky-header")).toBe(true);
  expect(box.hasAttribute("data-zebra")).toBe(false);
  expect(table.getAttribute("aria-busy")).toBeNull();
});

test("a hidden caption still names the table; no footer without footers; zebra rows; a header not sticky", () => {
  const { container } = render(
    draw({ hideCaption: true, zebra: true, stickyHeader: false, columns: [{ key: "name", header: "Name" }] }),
  );
  expect(screen.getByRole("table", { name: "People" })).toBeDefined();
  expect(container.querySelector("caption")!.className).toMatch("hidden");
  expect(container.querySelector("tfoot")).toBeNull();
  expect(container.firstElementChild!.hasAttribute("data-zebra")).toBe(true);
  expect(container.firstElementChild!.hasAttribute("data-sticky-header")).toBe(false);
  // A row header only where asked: plain cells otherwise, keyed by index without an id.
  expect(screen.queryAllByRole("rowheader")).toHaveLength(0);
  cleanup();
  render(
    <Table caption="Words" columns={[{ key: "word", header: "Word" }]} rows={[{ word: "one" }, { word: "two" }]} />,
  );
  expect(screen.getAllByRole("cell").map((each) => each.textContent)).toEqual(["one", "two"]);
});

test("sortable columns: a button in their header; a press sorts ascending, then descending, then not at all", () => {
  const change = vi.fn();
  render(draw({ onSortChange: change }));
  const [name, age, city] = screen.getAllByRole("columnheader");
  expect(name!.getAttribute("aria-sort")).toBe("none");
  expect(city!.hasAttribute("aria-sort")).toBe(false);
  expect(within(city!).queryByRole("button")).toBeNull();
  const sortAge = within(age!).getByRole("button", { name: "Age" });
  expect(sortAge.getAttribute("data-variant")).toBe("transparent");
  const drawn = () => [...sortAge.querySelectorAll("path")].map((path) => path.getAttribute("d"));
  // Not sorted yet: both arrows; sorted: the one way it goes.
  expect(drawn()).toContain(ICON_PATHS.sort.rounded);
  fireEvent.click(sortAge);
  expect(change).toHaveBeenLastCalledWith({ column: "age", direction: "ascending" });
  expect(age!.getAttribute("aria-sort")).toBe("ascending");
  expect(drawn()).toContain(ICON_PATHS["chevron-up"].rounded);
  expect(column(0)).toEqual(["Rui", "Eva", "Ana"]);
  fireEvent.click(sortAge);
  expect(age!.getAttribute("aria-sort")).toBe("descending");
  expect(column(0)).toEqual(["Ana", "Eva", "Rui"]);
  fireEvent.click(sortAge);
  expect(change).toHaveBeenLastCalledWith(null);
  expect(age!.getAttribute("aria-sort")).toBe("none");
  expect(column(0)).toEqual(["Ana", "Rui", "Eva"]);
  // Another column starts ascending again.
  fireEvent.click(sortAge);
  fireEvent.click(within(name!).getByRole("button"));
  expect(change).toHaveBeenLastCalledWith({ column: "name", direction: "ascending" });
  expect(age!.getAttribute("aria-sort")).toBe("none");
});

test("controlled sorting, a default one, a column's own comparison and value", () => {
  const change = vi.fn();
  const columns: TableColumn<Person>[] = [
    { key: "name", header: "Name", sortable: true, compare: (first, second) => first.name.length - second.name.length },
    { key: "city", header: "City", sortable: true, value: (person) => person.city?.length },
  ];
  render(draw({ columns, sort: { column: "city", direction: "descending" }, onSortChange: change }));
  // Descending too, empty values come last.
  expect(column(1)).toEqual(["Lagos", "Faro", ""]);
  fireEvent.click(screen.getByRole("button", { name: "Name" }));
  expect(change).toHaveBeenLastCalledWith({ column: "name", direction: "ascending" });
  // Controlled: it stays as given.
  expect(column(1)).toEqual(["Lagos", "Faro", ""]);
  cleanup();
  render(draw({ columns, defaultSort: { column: "name", direction: "descending" } }));
  expect(screen.getAllByRole("columnheader")[0]!.getAttribute("aria-sort")).toBe("descending");
});

test("selectable: a checkbox per row and one for all; selected rows active; it tells the selected keys", () => {
  const change = vi.fn();
  render(
    draw({
      selectable: true,
      selectAllLabel: "Select All",
      selectRowLabel: (row) => `Select ${row.name}`,
      onSelectionChange: change,
    }),
  );
  const all = screen.getByRole("checkbox", { name: "Select All" });
  const rui = screen.getByRole("checkbox", { name: "Select Rui" });
  // The checkbox column has an empty header cell holding select all, and a cell in the footer.
  expect(screen.getAllByRole("columnheader")).toHaveLength(4);
  fireEvent.click(rui);
  expect(change).toHaveBeenLastCalledWith(["rui"]);
  expect(rui.closest("tr")!.getAttribute("data-state")).toBe("active");
  expect(rui.closest("tr")!.hasAttribute("data-selected")).toBe(true);
  expect((all as HTMLInputElement).checked).toBe(false);
  fireEvent.click(all);
  expect(change).toHaveBeenLastCalledWith(["rui", "ana", "eva"]);
  expect((all as HTMLInputElement).checked).toBe(true);
  fireEvent.click(all);
  expect(change).toHaveBeenLastCalledWith([]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ana" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ana" }));
  expect(change).toHaveBeenLastCalledWith([]);
});

test("controlled selection, its own row keys and a default selection", () => {
  const change = vi.fn();
  render(
    draw({
      selectable: true,
      selectAllLabel: "Select All",
      selectRowLabel: (row) => `Select ${row.name}`,
      rowKey: (row) => row.name,
      selected: ["Eva"],
      onSelectionChange: change,
    }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ana" }));
  expect(change).toHaveBeenLastCalledWith(["Eva", "Ana"]);
  expect((screen.getByRole("checkbox", { name: "Select Ana" }) as HTMLInputElement).checked).toBe(false);
  cleanup();
  render(
    draw({ selectable: true, selectAllLabel: "All", selectRowLabel: (row) => row.name, defaultSelected: ["ana"] }),
  );
  expect((screen.getByRole("checkbox", { name: "Ana" }) as HTMLInputElement).checked).toBe(true);
  // With no rows, select all is not checked.
  cleanup();
  render(draw({ rows: [], selectable: true, selectAllLabel: "All", selectRowLabel: (row) => row.name }));
  expect((screen.getByRole("checkbox", { name: "All" }) as HTMLInputElement).checked).toBe(false);
});

test("selectable without names, its checkboxes still show", () => {
  render(draw({ selectable: true }));
  expect(screen.getAllByRole("checkbox")).toHaveLength(4);
});

test("empty: one cell across every column with what it is given", () => {
  render(
    draw({ rows: [], empty: <p>No people yet.</p>, selectable: true, selectAllLabel: "All", selectRowLabel: () => "" }),
  );
  const cell = screen.getByText("No people yet.").closest("td")!;
  expect(cell.getAttribute("colspan")).toBe("4");
  expect(cell.getAttribute("data-part")).toBe("empty");
  cleanup();
  const { container } = render(draw({ rows: [] }));
  expect(container.querySelector("tbody")!.children).toHaveLength(0);
});

test("loading: rows of skeletons, the table busy", () => {
  render(draw({ loading: true, loadingRows: 2, loadingLabel: "Loading people…" }));
  const table = screen.getByRole("table");
  expect(table.getAttribute("aria-busy")).toBe("true");
  const rows = table.querySelectorAll("tbody tr");
  expect(rows).toHaveLength(2);
  expect(rows[0]!.querySelectorAll("[data-skeleton-value], [aria-hidden]").length).toBeGreaterThan(0);
  expect(screen.queryByText("Ana")).toBeNull();
  expect(screen.getByRole("status", { name: "Loading people…" })).toBeDefined();
  cleanup();
  render(draw({ loading: true, selectable: true, selectAllLabel: "All", selectRowLabel: () => "" }));
  expect(screen.getByRole("table").querySelectorAll("tbody tr")).toHaveLength(3);
  expect(screen.getByRole("table").querySelector("tbody tr")!.children).toHaveLength(4);
});

test("rows of its own, from children", () => {
  render(
    <Table caption="Custom" columns={[{ key: "a", header: "A" }]}>
      <tr>
        <td>Own</td>
      </tr>
    </Table>,
  );
  expect(screen.getByRole("cell", { name: "Own" })).toBeDefined();
});

test("it builds on Box: every base property reaches its box and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw(base as Partial<TableProperties<Person>>),
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (base) => draw(base as Partial<TableProperties<Person>>),
    (container) => container.firstElementChild!,
  );
});

test("its parts build on Box, taking its look first; on a fill they take the text on it", () => {
  const first = (selector: string) => (container: HTMLElement) => container.querySelector(selector)!;
  const parts: [keyof TableProperties<Person>, string][] = [
    ["table", "[data-part='table']"],
    ["captionBox", "[data-part='caption']"],
    ["head", "[data-part='head']"],
    ["headerRow", "[data-part='header-row']"],
    ["headerCell", "[data-part='header-cell']"],
    ["body", "[data-part='body']"],
    ["row", "[data-part='row']"],
    ["cell", "[data-part='cell']"],
    ["foot", "[data-part='foot']"],
    ["footerRow", "[data-part='footer-row']"],
    ["footerCell", "[data-part='footer-cell']"],
  ];
  for (const [part, selector] of parts) buildsOnBox((look) => draw({ [part]: look }), first(selector));
  buildsOnBox((emptyCell) => draw({ rows: [], empty: "None", emptyCell }), first("[data-part='empty']"));
  buildsOnBox((sortButton) => draw({ sortButton }), first("[data-part='sort']"), { without: ["as"] });
  followsThePointer((sortButton) => draw({ sortButton }), first("[data-part='sort']"), { pressable: true });
  followsThePointer((row) => draw({ row }), first("[data-part='row']"));
  render(
    draw({
      variant: "filled",
      color: "red",
      selectable: true,
      selectAllLabel: "All",
      selectRowLabel: (row) => row.name,
      checkbox: { corner: "circle" },
    }),
  );
  expect(screen.getByRole("table").getAttribute("data-color")).toBe("inherit");
  expect(screen.getAllByRole("cell")[0]!.getAttribute("data-color")).toBe("inherit");
  expect(
    screen.getByRole("checkbox", { name: "Ana" }).closest("label")!.querySelector("[data-style-corner='circle']"),
  ).not.toBeNull();
});

test("cells: as tall as the size, padded like a section, parted by lines in the line style; zebra rows tinted; the header sticks", () => {
  const sheet = compile(join(process.cwd(), "source/table/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.cell[^{]*\{[^}]*block-size: var\(--current-minimum-size\)/);
  expect(sheet).toMatch(/\.cell[^{]*\{[^}]*padding-inline: var\(--current-section-padding\)/);
  expect(sheet).toMatch(/border-block-end: var\(--line-thickness\) var\(--line-style\) var\(--current-border-color\)/);
  expect(sheet).toMatch(
    /\[data-zebra\][^{]*\.row[^{]*:nth-child\(even\)[^{]*\{[^}]*background: var\(--current-transparent-color\)/,
  );
  expect(sheet).toMatch(/\[data-sticky-header\][^{]*\.head[^{]*\{[^}]*position: sticky/);
  // The sticky header covers the rows in the table's own background: its fill on a filled table (where the header's
  // text is the fill's text), the page's otherwise; never a foreign one.
  expect(sheet).toMatch(
    /\.whole\) \{[^}]*--table-background: color-mix\(\s*in srgb,\s*var\(--box-background\) calc\(var\(--box-on-fill, 0\) \* 100%\),\s*var\(--background-color\)\s*\)/,
  );
  expect(sheet).toMatch(/\[data-sticky-header\][^{]*\.head[^{]*\{[^}]*background: var\(--table-background\)/);
  expect(sheet).toMatch(/\.table \{[^}]*display: table/);
  expect(sheet).toMatch(/\.whole[^{]*\{[^}]*overflow: auto/);
});
