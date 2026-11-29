import type { ElementType, HTMLAttributes, ReactNode } from "react";
import type { IconName } from "@sharadox/icon-web-library/icon/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/** Filled, outlined, transparent, or inline (sitting in running text, like a link). */
export type BoxVariant = "filled" | "outlined" | "transparent" | "inline";
export type BoxDirection = "left-to-right" | "right-to-left" | "top-to-bottom" | "bottom-to-top";
export type BoxJustify = "start" | "center" | "end" | "left" | "right" | "space-between";
export type BoxAlign = "start" | "center" | "end" | "stretch" | "baseline";
export type BoxTextAlign = "start" | "center" | "end" | "left" | "right";
/** A step of the scale, in pixels. */
export type ScaleStep = 0 | 4 | 8 | 12 | 14 | 16 | 24 | 32 | 64 | 128;
/**
 * An interactive box's state. `index` (the default) leaves it to the pointer: it turns when hovered and pressed. Any
 * other is set and stays: `enabled` at rest, `hover` hovered, `active` and `loading` pressed (with the default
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
   * A soft light in the piece's color that breathes, floats, moves toward the pointer and swells while pressed:
   * `glow` alone with every default, or its own settings.
   */
  glow?: boolean | GlowOptions;
}

/** Every look a box can take, each for every width or per breakpoint. */
export interface BoxLook {
  variant?: Responsive<BoxVariant>;
  /** Any color of the interface (`brand`, `red`, a brand's own…); the box and everything inside take it. */
  color?: Responsive<string>;
  /** A color style for this box and everything inside (`black`, `white`, `inherit`). */
  colorStyle?: Responsive<string>;
  /** A corner style (`square`, `rounded-square`, `circle`). */
  corner?: Responsive<string>;
  /** A line style (`line`, `dotted`, `dashed`). */
  line?: Responsive<string>;
  /** An interactive size (`small`, `medium`, `large`). */
  size?: Responsive<string>;
  direction?: Responsive<BoxDirection>;
  justify?: Responsive<BoxJustify>;
  align?: Responsive<BoxAlign>;
  textAlign?: Responsive<BoxTextAlign>;
  /** Whether children wrap onto more lines when they don't fit (`nowrap` by default). */
  wrap?: Responsive<"wrap" | "nowrap">;
  gap?: Responsive<ScaleStep>;
  padding?: Responsive<ScaleStep>;
}

/** The looks every piece takes: variant, color, color style, corner, line, size, glass and glow. */
export interface PieceLook
  extends Pick<BoxLook, "variant" | "color" | "colorStyle" | "corner" | "line" | "size">, BoxModifications {}

/** An interactive piece's looks: a piece's, and a state. */
export interface InteractiveLook extends PieceLook {
  /** A state that stays (`index`, the default, follows the pointer). */
  state?: BoxState;
}

/** A piece's sections around its content: a prefix, a suffix, an icon first in the content. */
export interface Sections {
  /** A section before the content (an icon, a character…), at least square. */
  prefix?: ReactNode;
  /** A section after the content, at least square. */
  suffix?: ReactNode;
  /** An icon, first in the content. */
  icon?: IconName;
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
  /** Reacts to the pointer and the keyboard: hover and pressed looks, a pointer cursor, states. */
  interactive?: boolean;
  /**
   * Holds a form control (a text field, a select): interactive, with a text cursor, the field's font weight, a focus
   * ring while anything inside has focus, and a line between its sections.
   */
  field?: boolean;
  /** An interactive box's state (`index` by default: it follows the pointer). */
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
