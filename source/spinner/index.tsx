import type { CSSProperties } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { SpinnerProperties } from "@sharadox/graphical-user-interface-web-library/spinner/type";
import styles from "./index.module.scss";

const BARS = Array.from({ length: 8 }, (_, bar) => bar);

/**
 * The loading spinner: eight bars in a circle, each lighting up one after another clockwise and fading, so it leaves a
 * trail. It is the size of the text around it (`1em`), in its color, and hidden from screen readers (the busy element
 * says it is busy). It builds on Box: every base property works and wins over its defaults (a `span`).
 *
 * @example
 * <Spinner />
 */
export function Spinner({ className, ...base }: SpinnerProperties) {
  return (
    <Box
      as="span"
      state="index"
      {...defined(base)}
      className={classNames(styles.spinner, className)}
      data-spinner=""
      aria-hidden="true"
    >
      {BARS.map((bar) => (
        <span key={bar} className={styles.bar} style={{ "--spinner-bar": String(bar) } as CSSProperties} />
      ))}
    </Box>
  );
}
