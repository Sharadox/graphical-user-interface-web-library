import type { ElementType, HTMLAttributes, ReactNode } from "react";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { IndicatorProperties } from "@sharadox/graphical-user-interface-web-library/indicator/type";

/** Filled, outlined, transparent, or inline (sitting in running text, like a link). */
export type BoxVariant = "filled" | "outlined" | "transparent" | "inline";
/**
 * A box's background, with any variant: `index` (the variant's own: its fill, or its see-through tints while hovered
 * and pressed) or `none` (none in any state, no fill either: only its text and border show).
 */
export type BoxBackground = "index" | "none";
export type BoxDirection = "left-to-right" | "right-to-left" | "top-to-bottom" | "bottom-to-top";
export type BoxJustify = "start" | "center" | "end" | "left" | "right" | "space-between";
export type BoxAlign = "start" | "center" | "end" | "stretch" | "baseline";
export type BoxTextAlign = "start" | "center" | "end" | "left" | "right";
/** A step of the scale, in pixels. */
export type ScaleStep = 0 | 4 | 8 | 10 | 12 | 14 | 16 | 24 | 32 | 64 | 128;
/**
 * An interactive size, named by its height in pixels: `16`, `24`, `32` (every piece's default) or `48`. Its font and
 * icons are 10, 12, 14 and 16 pixels.
 */
export type BoxSize = 16 | 24 | 32 | 48;
/**
 * Whether a box draws its outline: `index` (its variant's edge, and the lines between its sections) or `none` (neither:
 * the box is its size less both edges, so a 16 box fits inside a 16 field).
 */
export type BoxOutline = "index" | "none";
/**
 * A box's state. `index` (the default on a pressable box) leaves it to the pointer: it turns when hovered and pressed.
 * Any other is set and stays: `enabled` at rest (the default on a box nothing presses), `hover` hovered, `active` pressed (keeping the hand), `loading` pressed (with the default
 * cursor), `disabled` faded.
 */
export type BoxState = "index" | "enabled" | "hover" | "active" | "loading" | "disabled";
/** A horizontal position: logical (`start`, `end`, following the reading direction), physical, or a brand's own. */
export type HorizontalPositionName = "start" | "center" | "end" | "left" | "right" | (string & {});
/** A vertical position: `start` (the top), `center`, `end` (the bottom), `top`, `bottom`, or a brand's own. */
export type VerticalPositionName = "start" | "center" | "end" | "top" | "bottom" | (string & {});
/** Whether a glow stays inside its box (over its fill, under its content) or spreads a little outside, behind it. */
export type GlowBoundary = "inside" | "outside";

/** A glow's own settings, each on its own; every one left out takes the interface's default. */
export interface GlowOptions {
  /** Where it rests across the box until the pointer comes near (`center` by default). */
  horizontal?: Responsive<HorizontalPositionName>;
  /** Where it rests down the box (`end`, the bottom, by default). */
  vertical?: Responsive<VerticalPositionName>;
  /** `outside` (the default): a little past the box, behind it; `inside`: within it. */
  boundary?: GlowBoundary;
  /** Rests hidden and shows only while the pointer is near, where the pointer is. */
  cursor?: boolean;
}

/** What a piece adds to its look, each on its own. */
export interface BoxModifications {
  /**
   * Blurs what is behind the piece's see-through background (an outlined or transparent box has one only while hovered
   * or pressed). On by default; `false` takes it away.
   */
  glass?: boolean;
  /**
   * Mirrors the alpha of the piece's see-through backgrounds, and only theirs: each becomes 100% less itself (the
   * resting 15% becomes 85%, hovered and pressed alike, a gradient color's gradient too), from the configured alphas,
   * so a brand's alpha configuration still drives it. Never its border, its text or anything else. Not a variant: the
   * variant keeps all its behavior, only the see-through backgrounds it uses turn. Off on a plain box, on by
   * default on everything that floats over the page (the navigation bar and its phone menu, dialogs, tips, menus,
   * lists, panels, notifications, a sticky side menu); `false` turns it off.
   */
  opaqueTransparency?: boolean;
  /**
   * A soft light in the piece's color that breathes, floats, moves toward the pointer and swells while pressed:
   * `glow` alone with every default, or its own settings.
   */
  glow?: boolean | GlowOptions;
}

/** Every look a box can take, each for every width or per breakpoint. */
export interface BoxLook {
  variant?: Responsive<BoxVariant>;
  /** Its background with its variant: `index` (the variant's own, the default) or `none`. */
  background?: Responsive<BoxBackground>;
  /**
   * Any color of the interface (`brand`, `red`, a brand's own…); the box and everything inside take it. `inherit`
   * follows the parent: its current color, or the text on its fill inside a filled parent, so it always shows. Pieces
   * without one wear `index`.
   */
  color?: Responsive<"inherit" | (string & {})>;
  /**
   * The color its background is painted in (any color of the interface, `index`, `inherit`), its own color by default;
   * its text and border keep `color`. Outlined and transparent boxes (and inline ones with a background) take that
   * color's see-through tint at rest too, and its hover and pressed tints; a filled box is filled with it. It composes
   * with `background`: `none` still takes the background away. `inherit`
   * takes what the parent hands down (its color, or the text on its fill) and passes it on as it is.
   */
  backgroundColor?: Responsive<"inherit" | (string & {})>;
  /** A color style for this box and everything inside (`black`, `white`, `inherit`). */
  colorStyle?: Responsive<string>;
  /**
   * A corner style (`square`, `rounded`, `circle`: 24-pixel corners, so a box of any size, 16 to 48 pixels
   * tall, has fully round ends, a radius never being more than half the box; a taller one has 24-pixel corners).
   */
  corner?: Responsive<string>;
  /** A line style (`line`, `dotted`, `dashed`). */
  line?: Responsive<string>;
  /**
   * Whether it draws its outline: `index` (the default: its variant's edge and the lines between its sections) or
   * `none` (neither, and it is as tall as its size less both edges: a tag inside a 16 field).
   */
  outline?: Responsive<BoxOutline>;
  /** An interactive size, named by its height in pixels: `16`, `24`, `32` (the default) or `48`; `{ base: 16, 960: 48 }`. */
  size?: Responsive<BoxSize>;
  direction?: Responsive<BoxDirection>;
  justify?: Responsive<BoxJustify>;
  align?: Responsive<BoxAlign>;
  textAlign?: Responsive<BoxTextAlign>;
  /** Whether children wrap onto more lines when they don't fit (`nowrap` by default). */
  wrap?: Responsive<"wrap" | "nowrap">;
  gap?: Responsive<ScaleStep>;
  padding?: Responsive<ScaleStep>;
}

/** A piece's sections around its content: a prefix, a suffix, an icon first in the content. */
export interface Sections {
  /** A section before the content (an icon, a character…), at least square. */
  prefix?: ReactNode;
  /** A section after the content, at least square. */
  suffix?: ReactNode;
  /** An icon, first in the content. */
  icon?: IconName;
  /**
   * A little mark over a corner or an edge of the box (an unread count, an online dot): `indicator` alone is a dot at
   * the end of the end; its own settings place it anywhere and give it a count, content, a label for screen readers
   * and any look (see `Indicator`). It takes the box's color style, corner, line and glass, then its own defaults
   * (16, filled, active, in the box's color: `inherit`) and settings; a count of 0 hides it unless `showZero`. `false` draws none; a void element (an `hr`, an `img`) holds none.
   */
  indicator?: boolean | IndicatorProperties;
}

/**
 * Every base property, typed: what each piece builds on (its own properties extend these, minus any it gives another
 * meaning), so whatever a box can do, every piece can.
 */
export interface BaseProperties
  extends BoxLook, BoxModifications, Sections, Omit<HTMLAttributes<HTMLElement>, "color" | "prefix"> {
  /** The element (a tag or a component such as next/link's `Link`); `div` by default. */
  as?: ElementType;
  /** Holds one icon or character: square, with no padding. */
  square?: boolean;
  /**
   * Reacts to the pointer and the keyboard: hover and pressed looks, states, its content in sections (a spinner over
   * it while loading), and the hand cursor where a click does something (a button, a label, a link with an address, a
   * click handler, a role such as `button`, `tab` or `option`).
   */
  interactive?: boolean;
  /**
   * Holds a form control (a text field, a select): interactive, with a text cursor, the field's font weight, a focus
   * ring while anything inside has focus, and a line between its sections.
   */
  field?: boolean;
  /**
   * A box's state: `index` by default on a pressable box (it follows the pointer), `enabled` on any other. Given alone,
   * the box takes the state without sections.
   */
  state?: BoxState;
}

export interface BoxProperties extends BaseProperties {
  /** Anything else the element takes (`href`, `type`, `disabled`…). */
  [attribute: string]: unknown;
}

/**
 * A part of a piece (a select's options panel, a dialog's close button…): every base property of a box but its
 * content. It takes its piece's look first (color, color style, corner, line, size and glass), then its own.
 */
export type PartProperties = Omit<BaseProperties, "children"> & { [attribute: string]: unknown };
