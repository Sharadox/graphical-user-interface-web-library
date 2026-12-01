import type { CSSProperties } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import { responsiveStyle } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { GridItemProperties } from "@sharadox/graphical-user-interface-web-library/grid-item/type";
import styles from "./index.module.scss";

/** A span in CSS. */
const span = (count: number) => `span ${count}`;

/**
 * One item of a `Grid`, placed and aligned on its own: a named `area` (which it fills), how many columns and rows it
 * spans, the lines it starts and ends at (`columnStart={1} columnEnd={-1}` spans the whole row; an end wins over a
 * span, a span and lines over the area on their side), and where it sits in its cell (`justifySelf`, `alignSelf`, or
 * both with `placeSelf`; the grid's by default). Every value works for every width or per breakpoint. Left alone, the
 * grid's flow places it.
 *
 * It builds on Box: every base property works and wins (any element with `as`, any look, its own content centered);
 * with no variant by default, it is a layout box.
 *
 * @example
 * <GridItem as="header" area="header">…</GridItem>
 * <GridItem columnSpan={{ base: 1, 960: 2 }} placeSelf="stretch">…</GridItem>
 */
export function GridItem({
  area,
  columnSpan,
  columnStart,
  columnEnd,
  rowSpan,
  rowStart,
  rowEnd,
  justifySelf,
  alignSelf,
  placeSelf,
  className,
  style,
  ...base
}: GridItemProperties) {
  const values = responsiveStyle([
    ["grid-item-area", area, "auto"],
    ["grid-item-column-span", columnSpan, "var(--grid-item-area)", span],
    ["grid-item-column-start", columnStart, "var(--grid-item-area)"],
    ["grid-item-column-end", columnEnd, "var(--grid-item-column-span)"],
    ["grid-item-row-span", rowSpan, "var(--grid-item-area)", span],
    ["grid-item-row-start", rowStart, "var(--grid-item-area)"],
    ["grid-item-row-end", rowEnd, "var(--grid-item-row-span)"],
    ["grid-item-justify-self", justifySelf ?? placeSelf, "auto"],
    ["grid-item-align-self", alignSelf ?? placeSelf, "auto"],
  ]);
  return (
    <Box
      {...defined(base)}
      {...values.attributes}
      data-grid-item=""
      className={classNames(styles.item, className)}
      style={{ ...values.style, ...style } as CSSProperties}
    />
  );
}
