import { classNames } from "@sharadox/web-library/class-name";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import type { SeparatorProperties } from "@sharadox/graphical-user-interface-web-library/separator/type";
import styles from "./index.module.scss";

/**
 * A line between things: across a column by default, or vertical between items in a row. It is the color's border
 * color (index's by default), in the line style and thickness. It builds on Box: every base property works and wins
 * over its defaults. It is an `hr` (a box holding nothing renders as a void element), named a separator either way.
 *
 * @example
 * <Separator />
 * <Separator orientation="vertical" line="dashed" />
 */
export function Separator({ orientation = "horizontal", className, ...base }: SeparatorProperties) {
  return (
    <Box
      as="hr"
      color="index"
      state="index"
      {...base}
      role="separator"
      {...(orientation === "vertical" && { "aria-orientation": "vertical" })}
      data-orientation={orientation}
      className={classNames(styles.separator, className)}
    />
  );
}
