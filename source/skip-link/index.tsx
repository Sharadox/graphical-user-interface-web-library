"use client";
import type { FocusEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { SkipLinkProperties } from "@sharadox/graphical-user-interface-web-library/skip-link/type";
import styles from "./index.module.scss";
import { defined } from "@sharadox/graphical-user-interface-web-library/box";

/**
 * The page's first link, straight to its main content past the bar and menus. Hidden until the keyboard reaches it
 * (a mouse or a finger never sees it), then shown over the page's top start corner, above everything: it enters the
 * browser's top layer while focused (after the bar, which lives there, so above it, and above floating panels,
 * notifications and the rest of the page) and leaves it on blur; where the browser has no Popover API, its stacking
 * order keeps it above the page. Put it first in the body. It builds on its button (and so on Box): every button
 * property works and wins over its defaults; its own `onFocus` and `onBlur` still run.
 *
 * @example
 * <SkipLink label="Skip to the Content" />
 * <main id="main">…</main>
 */
export function SkipLink({ label, href = "#main", className, onFocus, onBlur, ...base }: SkipLinkProperties) {
  return (
    <Button
      {...defined(base)}
      href={href}
      popover="manual"
      onFocus={(event: FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
        event.currentTarget.showPopover?.();
        onFocus?.(event);
      }}
      onBlur={(event: FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
        const link = event.currentTarget;
        if (link.isConnected) link.hidePopover?.();
        onBlur?.(event);
      }}
      data-skip-link=""
      className={classNames(styles.skipLink, className)}
    >
      {label}
    </Button>
  );
}
