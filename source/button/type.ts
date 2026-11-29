import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ComponentType, ReactNode } from "react";
import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** What a link component receives to draw a button-looking link (next/link's `Link` by default). */
export interface ButtonLinkProperties extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  children?: ReactNode;
}

/**
 * A button, or a link that looks like one (with `href`): every base property of a box (it builds on Box), every
 * attribute of a button or a link, and its own. Its tag is its own (a `<button>`, or the link component), so `as`
 * isn't one of them.
 */
export interface ButtonProperties
  extends
    Omit<BaseProperties, "as">,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProperties | "disabled">,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseProperties | "href" | "type"> {
  /** Shows the spinner instead of the words and ignores clicks while an action runs. */
  loading?: boolean;
  disabled?: boolean;
  /**
   * Chosen (a tab, an option, a day): the active state, over any set one, without ignoring clicks, so it can still be
   * pressed and focused. Disabled and loading still win.
   */
  chosen?: boolean;
  /** Where it leads: a link that looks like a button. */
  href?: string;
  /** The link component (a site's own, such as one gliding to sections): next/link's `Link` by default. */
  link?: ComponentType<ButtonLinkProperties>;
}
