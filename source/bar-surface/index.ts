/**
 * The surface of what floats over the page as it scrolls (the site's bar and its phone menu, a sticky side menu): the
 * page's `background` color's see-through tint at its pressed alpha (the bar is active), that alpha mirrored (opaque
 * transparency: 15% becomes 85%), blurred behind (glass: the
 * `glass` style mixin of `@use "bar-surface"`). One source, so the pieces wearing it never drift apart. Spread it under
 * a piece's own look (a variant, a color) and before the caller's, which win.
 *
 * @example
 * <Box as="nav" variant="transparent" {...BAR_SURFACE} {...base} className={styles.sticky} />
 * // index.module.scss: @use "bar-surface"; .sticky { @include bar-surface.glass; }
 */
export const BAR_SURFACE = {
  state: "active",
  background: "index",
  backgroundColor: "background",
  opaqueTransparency: true,
} as const;
