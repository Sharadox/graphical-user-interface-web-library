import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { WrapperProperties } from "@sharadox/graphical-user-interface-web-library/wrapper/type";
import styles from "./index.module.scss";

/**
 * The page's width: a box as wide as its container up to `--wrapper-width` (1280, its padding included), centered,
 * with `--wrapper-padding` (16) inside on each side, so content never touches the screen's edges, and
 * `--wrapper-block-padding` (32) above and below, while no padding is passed. It builds on Box: every base property
 * works (any element with `as`).
 *
 * @example
 * <Wrapper as="main" direction="top-to-bottom" gap={64}>…</Wrapper>
 */
export function Wrapper({ className, ...box }: WrapperProperties) {
  return (
    <Box
      {...defined(box)}
      data-wrapper=""
      className={classNames(styles.wrapper, box.padding === undefined && styles.padded, className)}
    />
  );
}
