import { classNames } from "@sharadox/web-library/class-name";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { SkipLinkProperties } from "@sharadox/graphical-user-interface-web-library/skip-link/type";
import styles from "./index.module.scss";
import { defined } from "@sharadox/graphical-user-interface-web-library/box";

/**
 * The page's first link, straight to its main content past the bar and menus. Hidden until the keyboard reaches it
 * (a mouse or a finger never sees it), then shown over the page's top start corner. Put it first in the body. It
 * builds on its button (and so on Box): every button property works and wins over its defaults.
 *
 * @example
 * <SkipLink label="Skip to the Content" />
 * <main id="main">…</main>
 */
export function SkipLink({ label, href = "#main", className, ...base }: SkipLinkProperties) {
  return (
    <Button {...defined(base)} href={href} data-skip-link="" className={classNames(styles.skipLink, className)}>
      {label}
    </Button>
  );
}
