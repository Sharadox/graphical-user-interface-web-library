import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A small square showing one thing, drawn only from the data it's given (it knows nothing of sessions): someone's
 * avatar (no `name`, the user icon; a name, its initial; a picture, the picture), or any text, children, icon, color
 * or gradient. It builds on Box: every base property works (`icon` among them, in place of the user icon), and wins
 * over its defaults.
 */
export interface AvatarProperties extends BaseProperties {
  /** Whose (an account's Name, as written): names the image and gives the initial. Left out: nobody, the user icon. */
  name?: string;
  /** The picture's address, the box's background (its border and fill stay); failing, what it shows without one. */
  picture?: string;
  /** Any text, shown whole in place of the name's initial ("+3", "AB", an emoji); it names the image without a name or label. */
  text?: string;
  /** A color alone: filled in its `color` (a palette color, or a gradient one such as `rainbow`), nothing on it. */
  swatch?: boolean;
  /** Any CSS gradient (`linear-gradient(…)`), painted like a picture inside its border, under what it shows. */
  gradient?: string;
  /** Names it without a name (the user icon's "Signed Out" by default; a swatch, a gradient, an icon, a text). */
  label?: string;
}
