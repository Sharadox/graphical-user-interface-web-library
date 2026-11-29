import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { BadgeProperties } from "@sharadox/graphical-user-interface-web-library/badge/type";
import styles from "./index.module.scss";

/**
 * A badge: a short label (a status, a count, "New") sitting in running text. It builds on Box: every base property
 * works and wins over its defaults (a medium, filled index `span`).
 *
 * @example
 * <Badge color="success" variant="outlined">Online</Badge>
 */
export function Badge({ className, ...box }: BadgeProperties) {
  return (
    <Box
      as="span"
      variant="filled"
      color="index"
      size="medium"
      state="index"
      {...defined(box)}
      data-badge=""
      className={classNames(styles.badge, box.padding === undefined && styles.padded, className)}
    />
  );
}
