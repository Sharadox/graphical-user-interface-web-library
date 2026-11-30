import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { SpinnerProperties } from "@sharadox/graphical-user-interface-web-library/spinner/type";
import styles from "./index.module.scss";

/**
 * The loading spinner: the icon library's `spinner` (eight bars in a circle, in the current corner style like every
 * icon), drawn inline so each bar is its own path, lighting up one after another clockwise and fading, so it leaves a
 * trail (slower, never still, under reduced motion). It is the size of the text around it (`1em`), in its color, and
 * hidden from screen readers (the busy element says it is busy). It builds on Box: every base property works and wins
 * over its defaults (a `span`).
 *
 * @example
 * <Spinner />
 */
export function Spinner({ className, ...base }: SpinnerProperties) {
  return (
    <Box
      as="span"
      {...defined(base)}
      className={classNames(styles.spinner, className)}
      data-spinner=""
      aria-hidden="true"
    >
      <Icon name="spinner" />
    </Box>
  );
}
