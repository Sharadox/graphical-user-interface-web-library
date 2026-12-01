"use client";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import { useState } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type {
  PaginationItem,
  PaginationProperties,
  PaginationRangeOptions,
} from "@sharadox/graphical-user-interface-web-library/pagination/type";
import styles from "./index.module.scss";

/**
 * The pages a pagination shows for `page` of `count`: the `boundaries` first and last, the `siblings` on each side of
 * the current one, and an ellipsis for each longer gap (a gap of one page shows that page). A page out of range shows
 * the nearest one.
 *
 * @example
 * paginationRange(5, 10); // [1, "ellipsis", 4, 5, 6, "ellipsis", 10]
 */
export function paginationRange(
  page: number,
  count: number,
  { siblings = 1, boundaries = 1 }: PaginationRangeOptions = {},
): PaginationItem[] {
  const current = Math.min(Math.max(page, 1), count);
  // Few enough to show them all in no more room than a gap would take: every page.
  if (count <= 2 * (boundaries + siblings) + 3) return Array.from({ length: count }, (_, index) => index + 1);
  const shown = new Set<number>();
  for (let step = 0; step < boundaries; step++) shown.add(1 + step).add(count - step);
  for (let step = -siblings; step <= siblings; step++) shown.add(current + step);
  const numbers = [...shown].filter((each) => each >= 1 && each <= count).sort((first, second) => first - second);
  const items: PaginationItem[] = [];
  let previous = 0;
  // Before 1 and after the last, a page that isn't there: a gap at either end shows too.
  for (const each of [...numbers, count + 1]) {
    if (each - previous === 2) items.push(previous + 1);
    else if (each - previous > 2) items.push("ellipsis");
    if (each <= count) items.push(each);
    previous = each;
  }
  return items;
}

/**
 * Pages: previous, the page buttons (the first and last, the current one's neighbors, an ellipsis between) and next,
 * with first and last buttons (a double chevron; shown by default, `firstAndLast={false}` takes them away), in a
 * `nav` landmark named by `label`. The
 * current page is active and `aria-current="page"` (on a fill, where active looks the same, also underlined); previous and next are disabled at the ends. Controlled (`page`) or not
 * (`defaultPage`). In link mode (`href`) every page is a link to its address (next/link's `Link`, or `link`); otherwise
 * a button. Compact on phones by default (below 640 pixels: previous, `3 / 10`, next), `always` or `never`. A row, or a
 * column (`orientation="vertical"`, previous and first up, next and last down, each with its own chevrons); across,
 * the chevrons are relative icons (`chevron-start`, `chevron-end`, `chevron-double-start`, `chevron-double-end`), so
 * they point along the reading direction, from the server's first paint.
 *
 * It builds on Box: every base property reaches its `nav` and wins over its defaults. Its parts take its color (on a
 * filled one, the text on its fill), color style, corner, line, size and glass, then their own: `list` (a `ul`, gap 4),
 * `pageButton`, `previousButton`, `nextButton`, `firstButton`, `lastButton` (outlined buttons), `ellipsisBox` and
 * `statusBox`.
 *
 * @example
 * <Pagination label="Pages" count={12} previousLabel="Previous Page" nextLabel="Next Page" href={(page) => `/en/articles?page=${page}`} />
 */
export function Pagination(properties: PaginationProperties) {
  const {
    label,
    count,
    page,
    defaultPage = 1,
    onChange,
    href,
    link,
    previousLabel,
    nextLabel,
    firstAndLast = true,
    firstLabel,
    lastLabel,
    pageLabel,
    compact = "phone",
    status = (current: number, total: number) => `${current} / ${total}`,
    orientation = "horizontal",
    siblings,
    boundaries,
    list,
    pageButton,
    previousButton,
    nextButton,
    firstButton,
    lastButton,
    ellipsisBox,
    statusBox,
    className,
    ...base
  } = properties;
  const [own, setOwn] = useState(defaultPage);
  const current = page ?? own;
  const go = (next: number) => {
    if (page === undefined) setOwn(next);
    onChange?.(next);
  };
  const vertical = orientation === "vertical";
  const part = (own: PartProperties | undefined, name: string) => {
    const each = insidePartProperties(base, own);
    return { ...each, "data-part": name, className: classNames(styles[name], each.className) };
  };
  /** A button going to a page: a link to its address in link mode, disabled where it would go nowhere. */
  const to = (target: number, disabled = false) => ({
    ...(href && { href: href(target), link }),
    disabled,
    onClick: () => go(target),
  });
  const step = (
    target: number,
    disabled: boolean,
    name: string | undefined,
    look: PartProperties | undefined,
    icon: IconName,
    extra: string,
  ) => (
    <li className={styles.item}>
      <Button square icon={icon} {...part(look, extra)} {...to(target, disabled)} aria-label={name} />
    </li>
  );
  // Across, the icons are relative: they point to the start and the end, whatever the reading direction.
  const backward = vertical ? "chevron-up" : "chevron-start";
  const forward = vertical ? "chevron-down" : "chevron-end";
  const first = vertical ? "chevron-double-up" : "chevron-double-start";
  const last = vertical ? "chevron-double-down" : "chevron-double-end";
  return (
    <Box
      as="nav"
      color="index"
      {...defined(base)}
      aria-label={label}
      data-compact={compact}
      data-orientation={orientation}
      className={classNames(styles.pagination, className)}
    >
      <Box as="ul" direction={vertical ? "top-to-bottom" : "left-to-right"} gap={4} wrap="wrap" {...part(list, "list")}>
        {firstAndLast && step(1, current <= 1, firstLabel, firstButton, first, "first")}
        {step(current - 1, current <= 1, previousLabel, previousButton, backward, "previous")}
        {paginationRange(current, count, { siblings, boundaries }).map((item, index) => (
          <li key={index} className={classNames(styles.item, styles.page)}>
            {item === "ellipsis" ? (
              <Box as="span" aria-hidden="true" {...part(ellipsisBox, "ellipsis")}>
                …
              </Box>
            ) : (
              <Button
                {...part(pageButton, "number")}
                {...to(item)}
                chosen={item === current}
                {...(item === current && { "aria-current": "page" })}
                {...(pageLabel && { "aria-label": pageLabel(item) })}
              >
                {item}
              </Button>
            )}
          </li>
        ))}
        <li className={classNames(styles.item, styles.statusItem)}>
          <Box as="span" {...part(statusBox, "status")}>
            {status(current, count)}
          </Box>
        </li>
        {step(current + 1, current >= count, nextLabel, nextButton, forward, "next")}
        {firstAndLast && step(count, current >= count, lastLabel, lastButton, last, "last")}
      </Box>
    </Box>
  );
}
