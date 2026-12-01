import type { CSSProperties } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import { cssLength, responsiveStyle } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { GridProperties, GridTracks } from "@sharadox/graphical-user-interface-web-library/grid/type";
import styles from "./index.module.scss";

/** A step of the scale in CSS. */
const scaleStep = (step: number) => `var(--scale-${step})`;

/** Tracks in CSS: a count of equal tracks, as many as fit at the axis's minimum, or a track list as written. */
const tracks = (minimum: string) => (value: GridTracks) =>
  typeof value === "number"
    ? `repeat(${value}, minmax(0, 1fr))`
    : value === "auto-fit" || value === "auto-fill"
      ? `repeat(${value}, minmax(min(var(--grid-${minimum}-minimum), 100%), 1fr))`
      : value;

/** Areas in CSS: CSS's own quoted rows as written, or rows parted by commas, each quoted. */
const areaRows = (areas: string) =>
  areas.includes('"')
    ? areas
    : areas
        .split(",")
        .map((row) => `"${row.trim().replace(/\s+/g, " ")}"`)
        .join(" ");

/**
 * A grid, to compose any layout: columns and rows (a count of equal tracks, as many as fit at a minimum width with
 * `auto-fit` or `auto-fill` for cards that rearrange themselves, or any track list), named areas, the gaps between rows
 * and columns (from the scale; the box's `gap` for both by default), where the items sit in their cells and where the
 * tracks sit in the grid (each axis apart, or both with `placeItems` and `placeContent`), how items without a place
 * flow in, and the size of tracks made beyond the template. Every value works for every width or per breakpoint.
 * `GridItem` places one item: its span, start and end lines, area and own alignment.
 *
 * Its items fill their cells by default (each as wide as its column and as tall as its row: cards of one height and
 * width), and the tracks sit in the middle of the grid; `placeItems`, `justifyItems` and `alignItems` change it
 * (`placeItems="center"` centers each item in its cell). One column, and no
 * variant, by default. It builds on Box: every base property works and wins (any element with `as`, any look), but the
 * flex box's `justify`, `align` and `wrap`, which its own alignment replaces; with a prefix or a suffix, the box is a
 * row of its sections and its content is the grid.
 *
 * @example
 * <Grid as="ul" columns="auto-fit" columnMinimum={240} gap={16}>…</Grid>
 * <Grid columns={3} placeItems="center">…</Grid>
 * <Grid columns={{ base: 1, 960: "240px 1fr" }} areas={{ base: "header, main", 960: "header header, side main" }} gap={24}>
 *   <GridItem area="header">…</GridItem>
 * </Grid>
 */
export function Grid({
  columns,
  rows,
  columnMinimum,
  rowMinimum,
  areas,
  autoFlow,
  autoColumns,
  autoRows,
  rowGap,
  columnGap,
  justifyItems,
  alignItems,
  placeItems,
  justifyContent,
  alignContent,
  placeContent,
  className,
  style,
  ...base
}: GridProperties) {
  const values = responsiveStyle([
    ["grid-columns", columns, "none", tracks("column")],
    ["grid-rows", rows, "none", tracks("row")],
    ["grid-column-minimum", columnMinimum, "240px", cssLength],
    ["grid-row-minimum", rowMinimum, "240px", cssLength],
    ["grid-areas", areas, "none", areaRows],
    ["grid-auto-flow", autoFlow, "row"],
    ["grid-auto-columns", autoColumns, "auto", cssLength],
    ["grid-auto-rows", autoRows, "auto", cssLength],
    ["grid-row-gap", rowGap, "var(--box-gap)", scaleStep],
    ["grid-column-gap", columnGap, "var(--box-gap)", scaleStep],
    ["grid-justify-items", justifyItems ?? placeItems, "stretch"],
    ["grid-align-items", alignItems ?? placeItems, "stretch"],
    ["grid-justify-content", justifyContent ?? placeContent, "center"],
    ["grid-align-content", alignContent ?? placeContent, "center"],
  ]);
  return (
    <Box
      {...defined(base)}
      {...values.attributes}
      data-grid=""
      className={classNames(styles.grid, className)}
      style={{ ...values.style, ...style } as CSSProperties}
    />
  );
}
