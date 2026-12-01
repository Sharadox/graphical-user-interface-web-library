/**
 * Every custom property a piece sets per breakpoint with `responsiveProperties` (free values: tracks, lengths, ratios),
 * each once. The interface's style sheet switches each to its breakpoint's value from that width (`[data-<name>-960]`
 * takes `--<name>-960`); the piece's own style reads the base (`--<name>: var(--<name>-base)`).
 *
 * @example
 * RESPONSIVE_PROPERTIES.includes("grid-columns"); // true
 */
export const RESPONSIVE_PROPERTIES: readonly string[] = [
  // Grid: its tracks, areas, flow, gaps and alignment.
  "grid-columns",
  "grid-rows",
  "grid-column-minimum",
  "grid-row-minimum",
  "grid-areas",
  "grid-auto-flow",
  "grid-auto-columns",
  "grid-auto-rows",
  "grid-row-gap",
  "grid-column-gap",
  "grid-justify-items",
  "grid-align-items",
  "grid-justify-content",
  "grid-align-content",
  // GridItem: where it sits and how it aligns in its cell.
  "grid-item-area",
  "grid-item-column-start",
  "grid-item-column-end",
  "grid-item-column-span",
  "grid-item-row-start",
  "grid-item-row-end",
  "grid-item-row-span",
  "grid-item-justify-self",
  "grid-item-align-self",
  // Image: its frame's ratio and how the picture fills it.
  "image-ratio",
  "image-fit",
  "image-position",
];
