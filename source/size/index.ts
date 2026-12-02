import type { BoxSize } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * Every interactive size, named by its height in pixels, smallest first: what a piece's `size` takes, and what the
 * design system shows each piece in.
 *
 * @example
 * SIZES; // [16, 24, 32, 48]
 */
export const SIZES = [16, 24, 32, 48] as const satisfies readonly BoxSize[];

/**
 * One size down: the next smaller size (48 gives 32, 32 gives 24, 24 gives 16), the smallest at the least (16 gives
 * 16). What a piece draws inside another a size smaller takes (a tag field's tags).
 *
 * @example
 * responsiveMap({ base: 32, 960: 48 }, sizeDown); // { base: 24, 960: 32 }
 */
export function sizeDown(size: BoxSize): BoxSize {
  return SIZES[Math.max(0, SIZES.indexOf(size) - 1)]!;
}
