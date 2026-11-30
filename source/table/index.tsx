"use client";
import { useId, useState, type ReactNode } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { Checkbox } from "@sharadox/graphical-user-interface-web-library/checkbox";
import { SkeletonValue } from "@sharadox/graphical-user-interface-web-library/skeleton-value";
import type {
  TableColumn,
  TableProperties,
  TableSort,
} from "@sharadox/graphical-user-interface-web-library/table/type";
import styles from "./index.module.scss";

/** Whether a value is missing, so it sorts last. */
const missing = (value: unknown) => value === undefined || value === null || value === "";

/**
 * How two values compare, ascending: numbers and dates by their size, anything else as words whose numbers count as
 * numbers (`item 2` before `item 10`); a missing value (`undefined`, `null`, empty) after every other.
 *
 * @example
 * [10, 2].sort(compareValues); // [2, 10]
 */
export function compareValues(first: unknown, second: unknown): number {
  if (missing(first) || missing(second)) return Number(missing(first)) - Number(missing(second));
  if ((typeof first === "number" && typeof second === "number") || (first instanceof Date && second instanceof Date))
    return Number(first) - Number(second);
  return String(first).localeCompare(String(second), undefined, { numeric: true });
}

/** A row's field. */
const field = <Row,>(row: Row, key: string) => (row as Record<string, unknown>)[key];

/** The rows in the order a sorting asks for (missing values last, either way); as given without one. */
function sorted<Row>(rows: readonly Row[], columns: readonly TableColumn<Row>[], sort: TableSort | null) {
  const column = sort && columns.find((each) => each.key === sort.column);
  if (!column) return rows.map((row, index) => ({ row, index }));
  const sign = sort.direction === "ascending" ? 1 : -1;
  const value = (row: Row) => (column.value ? column.value(row) : field(row, column.key));
  return rows
    .map((row, index) => ({ row, index }))
    .sort(({ row: first }, { row: second }) => {
      if (column.compare) return sign * column.compare(first, second);
      const [one, other] = [value(first), value(second)];
      if (missing(one) || missing(other)) return compareValues(one, other);
      return sign * compareValues(one, other);
    });
}

/**
 * A data table: a semantic `table` named by its `caption` (shown, or only read aloud with `hideCaption`), a header
 * row of column headers (`th scope="col"`), a body of rows from `columns` and `rows` (or `children` of its own), a
 * footer from the columns' `footer`s. A column's cells can name their rows (`rowHeader`: `th scope="row"`).
 *
 * Sortable columns have a button in their header (`aria-sort` on it: ascending, descending or none); a press sorts
 * ascending, then descending, then as given; controlled (`sort`) or not (`defaultSort`), by the column's `compare`
 * or `value` (numbers, dates, or words with their numbers in order; missing values last). With `selectable`, a
 * checkbox fronts every row and one in the header selects them all; selected rows are active; controlled
 * (`selected`) or not. With no rows, `empty` shows across every column; while `loading`, rows of skeletons, the table
 * busy. Rows are parted by lines in the line style, every other one tinted with `zebra`; cells are as tall as the size
 * (16, 32, 48) and padded like a section, so the size sets the density. Its box scrolls across on narrow screens; the
 * header row sticks while it scrolls down (`stickyHeader`, on by default, once the box has a height).
 *
 * It builds on Box: every base property reaches its box (outlined, index, around the table) and wins over its
 * defaults. Its parts take its color (on a filled one, the text on its fill), color style, corner, line, size and
 * glass, then their own: `table`, `captionBox`, `head`, `headerRow`, `headerCell`, `sortButton` (transparent),
 * `body`, `row`, `cell`, `foot`, `footerRow`, `footerCell`, `emptyCell` and `checkbox`.
 *
 * @example
 * <Table caption="Members" columns={[{ key: "name", header: "Name", rowHeader: true, sortable: true }, { key: "role", header: "Role" }]} rows={members} empty={<EmptyState title="No Members Yet" />} />
 */
export function Table<Row>(properties: TableProperties<Row>) {
  const {
    caption,
    hideCaption,
    columns,
    rows,
    rowKey = (row: Row, index: number) => String(field(row, "id") ?? index),
    sort,
    defaultSort = null,
    onSortChange,
    selectable,
    selected,
    defaultSelected = [],
    onSelectionChange,
    selectAllLabel = "",
    selectRowLabel = () => "",
    stickyHeader = true,
    zebra,
    empty,
    loading,
    loadingRows = 3,
    loadingLabel,
    table,
    captionBox,
    head,
    headerRow,
    headerCell,
    sortButton,
    body,
    row: rowPart,
    cell,
    foot,
    footerRow,
    footerCell,
    emptyCell,
    checkbox,
    className,
    children,
    ...base
  } = properties;
  const id = useId();
  const [ownSort, setOwnSort] = useState(defaultSort);
  const currentSort = sort === undefined ? ownSort : sort;
  const [ownSelected, setOwnSelected] = useState<readonly string[]>(defaultSelected);
  const currentSelected = selected ?? ownSelected;
  const part = (own: PartProperties | undefined, name: string, style: string) => {
    const each = insidePartProperties(base, own);
    return { ...each, "data-part": name, className: classNames(styles[style], each.className) };
  };
  const select = (next: string[]) => {
    if (selected === undefined) setOwnSelected(next);
    onSelectionChange?.(next);
  };
  const sortBy = (key: string) => {
    const next: TableSort | null =
      currentSort?.column !== key
        ? { column: key, direction: "ascending" }
        : currentSort.direction === "ascending"
          ? { column: key, direction: "descending" }
          : null;
    if (sort === undefined) setOwnSort(next);
    onSortChange?.(next);
  };
  const ordered = rows && sorted(rows, columns, currentSort);
  const keys = ordered?.map(({ row, index }) => rowKey(row, index)) ?? [];
  const allSelected = keys.length > 0 && keys.every((key) => currentSelected.includes(key));
  const width = columns.length + (selectable ? 1 : 0);
  const mark = (label: string, checked: boolean, change: (checked: boolean) => void) => (
    <Checkbox
      {...insidePartProperties(base, checkbox as PartProperties)}
      label={label}
      labelBox={{ className: styles.hidden }}
      checked={checked}
      onChange={change}
    />
  );
  const footers = columns.some((column) => column.footer !== undefined);
  const bodyCell = (column: TableColumn<Row>, content: ReactNode, key: string) => (
    <Box
      key={key}
      as={column.rowHeader ? "th" : "td"}
      justify={column.align ?? "start"}
      textAlign={column.align ?? "start"}
      {...part(cell, "cell", "cell")}
      {...(column.rowHeader && { scope: "row" })}
    >
      {content}
    </Box>
  );
  return (
    <Box
      variant="outlined"
      color="index"
      direction="top-to-bottom"
      align="stretch"
      justify="start"
      {...defined(base)}
      {...(stickyHeader && { "data-sticky-header": "" })}
      {...(zebra && { "data-zebra": "" })}
      className={classNames(styles.whole, className)}
    >
      {loading && loadingLabel && (
        <span role="status" aria-label={loadingLabel} className={styles.hidden}>
          {loadingLabel}
        </span>
      )}
      <Box as="table" {...part(table, "table", "table")} {...(loading && { "aria-busy": "true" })}>
        <Box
          as="caption"
          textAlign="start"
          {...part(captionBox, "caption", "caption")}
          id={`${id}-caption`}
          className={classNames(styles.caption, hideCaption && styles.hidden, captionBox?.className)}
        >
          {caption}
        </Box>
        <Box as="thead" {...part(head, "head", "head")}>
          <Box as="tr" {...part(headerRow, "header-row", "row")}>
            {selectable && (
              <Box as="th" scope="col" {...part(headerCell, "header-cell", "headerCell")}>
                {mark(selectAllLabel, allSelected, (checked) =>
                  select(checked ? [...currentSelected, ...keys.filter((key) => !currentSelected.includes(key))] : []),
                )}
              </Box>
            )}
            {columns.map((column) => {
              const sortedHere = currentSort?.column === column.key ? currentSort.direction : undefined;
              return (
                <Box
                  key={column.key}
                  as="th"
                  scope="col"
                  justify={column.align ?? "start"}
                  textAlign={column.align ?? "start"}
                  {...part(headerCell, "header-cell", "headerCell")}
                  {...(column.sortable && { "aria-sort": sortedHere ?? "none" })}
                >
                  {column.sortable ? (
                    <Button
                      variant="transparent"
                      justify={column.align === "end" ? "end" : "start"}
                      {...part(sortButton, "sort", "sort")}
                      onClick={() => sortBy(column.key)}
                    >
                      {column.header}
                      {/* Not sorted yet: both arrows; sorted: the one way it goes. */}
                      <Icon
                        name={
                          sortedHere === "ascending"
                            ? "chevron-up"
                            : sortedHere === "descending"
                              ? "chevron-down"
                              : "sort"
                        }
                        className={classNames(styles.sortIcon, !sortedHere && styles.unsorted)}
                      />
                    </Button>
                  ) : (
                    column.header
                  )}
                </Box>
              );
            })}
          </Box>
        </Box>
        <Box as="tbody" {...part(body, "body", "body")}>
          {loading
            ? Array.from({ length: loadingRows }, (_, index) => (
                <Box key={index} as="tr" {...part(rowPart, "row", "row")}>
                  {Array.from({ length: width }, (_, at) => (
                    <Box key={at} as="td" justify="start" {...part(cell, "cell", "cell")}>
                      {!(selectable && at === 0) && <SkeletonValue />}
                    </Box>
                  ))}
                </Box>
              ))
            : ordered
              ? ordered.length === 0
                ? empty !== undefined && (
                    <tr>
                      <Box as="td" colSpan={width} {...part(emptyCell, "empty", "emptyCell")}>
                        {empty}
                      </Box>
                    </tr>
                  )
                : ordered.map(({ row, index }, at) => {
                    const key = keys[at]!;
                    const chosen = currentSelected.includes(key);
                    return (
                      <Box
                        key={key}
                        as="tr"
                        {...part(rowPart, "row", "row")}
                        {...(chosen && { state: "active" as const, "data-selected": "" })}
                      >
                        {selectable &&
                          bodyCell(
                            { key: "", header: null },
                            mark(selectRowLabel(row), chosen, (checked) =>
                              select(
                                checked ? [...currentSelected, key] : currentSelected.filter((each) => each !== key),
                              ),
                            ),
                            "select",
                          )}
                        {columns.map((column) =>
                          bodyCell(
                            column,
                            column.cell ? column.cell(row, index) : String(field(row, column.key) ?? ""),
                            column.key,
                          ),
                        )}
                      </Box>
                    );
                  })
              : children}
        </Box>
        {footers && (
          <Box as="tfoot" {...part(foot, "foot", "foot")}>
            <Box as="tr" {...part(footerRow, "footer-row", "row")}>
              {selectable && <Box as="td" {...part(footerCell, "footer-cell", "footerCell")} />}
              {columns.map((column) => (
                <Box
                  key={column.key}
                  as="td"
                  justify={column.align ?? "start"}
                  textAlign={column.align ?? "start"}
                  {...part(footerCell, "footer-cell", "footerCell")}
                >
                  {column.footer}
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}
