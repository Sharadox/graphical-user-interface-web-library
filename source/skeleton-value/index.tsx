import { classNames } from "@sharadox/web-library/class-name";
import { lookAttributes } from "@sharadox/graphical-user-interface-web-library/box";
import type { SkeletonValueProperties } from "@sharadox/graphical-user-interface-web-library/skeleton-value/type";
import styles from "./index.module.scss";

/**
 * A skeleton for one value, not a whole card: an inline shimmering shape as wide as the awaited text (a name, a
 * count) or a circle (a picture), so everything around it (labels, buttons) shows at once.
 *
 * @example
 * <p>Devices: <Suspense fallback={<SkeletonValue width="2ch" label="Loading…" />}><DeviceCount /></Suspense></p>
 */
export function SkeletonValue({
  label,
  width = "8ch",
  circle,
  color = "index",
  colorStyle,
  corner,
}: SkeletonValueProperties) {
  const size = circle ? { width: `${circle}px`, height: `${circle}px` } : { width };
  return (
    <span
      className={classNames(styles.value, circle !== undefined && styles.circle)}
      style={size}
      {...lookAttributes({ color, colorStyle, corner })}
      {...(label ? { role: "status", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}
