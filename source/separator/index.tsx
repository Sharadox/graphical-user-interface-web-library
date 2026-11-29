import { classNames } from "@sharadox/web-library/class-name";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import type { SeparatorProperties } from "@sharadox/graphical-user-interface-web-library/separator/type";
import styles from "./index.module.scss";

/**
 * A line between things: across a column by default, or vertical between items in a row. It is the color's border
 * color (index's by default), in the line style and thickness. It builds on Box: every base property works and wins
 * over its defaults. It is a `div` with the separator role, as a box always has content to hold (an `hr` holds none).
 *
 * @example
 * <Separator />
 * <Separator orientation="vertical" line="dashed" />
 */
export function Separator({ orientation = "horizontal", className, ...base }: SeparatorProperties) {
  return (
    <Box
      color="index"
      {...base}
      role="separator"
      {...(orientation === "vertical" && { "aria-orientation": "vertical" })}
      data-orientation={orientation}
      className={classNames(styles.separator, className)}
    />
  );
}
