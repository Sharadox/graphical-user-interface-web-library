import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

/** A skip link builds on its button (and so on Box): every button property, its words, and where it goes. */
export interface SkipLinkProperties extends Omit<ButtonProperties, "children"> {
  /** What it says, in the page's language ("Skip to the Content"). */
  label: string;
  /** Where it goes: the main content's id, `#main` by default. */
  href?: string;
  /** Where it shows down the page, 16 pixels from its edge: `start` (the top, the default), `center` or `end`. */
  vertical?: "start" | "center" | "end";
  /**
   * Where it shows across the page, 16 pixels from its edge, following the reading direction: `start` (the default),
   * `center` or `end`.
   */
  horizontal?: "start" | "center" | "end";
}
