import type { ReactNode } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type {
  BreadcrumbItem,
  BreadcrumbProperties,
} from "@sharadox/graphical-user-interface-web-library/breadcrumb/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { Menu } from "@sharadox/graphical-user-interface-web-library/menu";
import styles from "./index.module.scss";

/**
 * Where a page sits: a `nav` named by `label` around an ordered list of the pages above it, each an inline link (or
 * text without an address), a chevron between them (`chevron-end`, pointing along the reading direction, or down in a column), the
 * last one the current page (`aria-current="page"`, active). Longer than `maxItems` (4 by default), the middle pages
 * collapse into a `…` menu of their links, the first and the last ones staying.
 *
 * It builds on Box: every base property reaches its `nav` and wins over its defaults. Its parts take its color (on a
 * filled one, the text on its fill), color style, corner, line, size and glass, then their own: `list` (the `ol`, gap
 * 4), `item` (each `li`), `separator`, `crumb` (each link or text), `current` (the last one's, over `crumb`) and
 * `moreButton` (the `…` menu: its button's look and its own parts).
 *
 * @example
 * <Breadcrumb label="Breadcrumb" moreLabel="Show Every Page" items={[{ label: "Home", href: "/en" }, { label: "Devices" }]} />
 */
export function Breadcrumb(properties: BreadcrumbProperties) {
  const {
    label,
    items,
    maxItems = 4,
    moreLabel,
    link,
    orientation = "horizontal",
    list,
    item,
    separator,
    crumb,
    current,
    moreButton,
    className,
    ...base
  } = properties;
  const vertical = orientation === "vertical";
  const part = (own: PartProperties | undefined, name: string) => {
    const each = insidePartProperties(base, own);
    return { ...each, "data-part": name, className: classNames(styles[name], each.className) };
  };
  // Too long: the first one, the collapsed ones, then as many of the last ones as fit.
  const collapsed = items.length > maxItems;
  const kept = Math.max(1, maxItems - 2);
  const hidden = collapsed ? items.slice(1, items.length - kept) : [];
  const shown = collapsed ? [items[0]!, ...items.slice(items.length - kept)] : items;
  const page = (each: BreadcrumbItem, last: boolean) => {
    const look = part({ ...crumb, ...(last && current) }, "crumb");
    const own = {
      variant: "inline" as const,
      icon: each.icon,
      ...look,
      ...(last && { "aria-current": "page" as const }),
    };
    if (each.href !== undefined)
      return (
        <Button {...own} href={each.href} link={link} chosen={last}>
          {each.label}
        </Button>
      );
    return (
      <Box as="span" {...(last && { state: "active" as const })} {...own}>
        {each.label}
      </Box>
    );
  };
  const entry = (key: string, first: boolean, content: ReactNode) => (
    <Box key={key} as="li" gap={4} {...part(item, "item")}>
      {!first && (
        <Box as="span" variant="inline" aria-hidden="true" {...part(separator, "separator")}>
          <Icon name={vertical ? "chevron-down" : "chevron-end"} />
        </Box>
      )}
      {content}
    </Box>
  );
  return (
    <Box
      as="nav"
      color="index"
      justify="start"
      {...defined(base)}
      aria-label={label}
      data-orientation={orientation}
      className={classNames(styles.breadcrumb, className)}
    >
      <Box
        as="ol"
        direction={vertical ? "top-to-bottom" : "left-to-right"}
        justify="start"
        align={vertical ? "start" : "center"}
        gap={4}
        wrap="wrap"
        {...part(list, "list")}
      >
        {shown.map((each, index) => {
          const last = index === shown.length - 1;
          return [
            entry(String(index), index === 0, page(each, last)),
            index === 0 &&
              collapsed &&
              entry(
                "more",
                false,
                <Menu
                  variant="inline"
                  square
                  {...insidePartProperties(base, moreButton)}
                  aria-label={moreLabel}
                  link={link}
                  items={hidden.map(({ label: name, href, icon }) => ({ label: name, href, icon }))}
                >
                  …
                </Menu>,
              ),
          ];
        })}
      </Box>
    </Box>
  );
}
