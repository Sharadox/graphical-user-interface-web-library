import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import { responsiveAttributes } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { IndicatorProperties } from "@sharadox/graphical-user-interface-web-library/indicator/type";
import styles from "./index.module.scss";

/** The most a count shows by default before it says "99+". */
const MAXIMUM = 99;

/**
 * A count as an indicator shows it: as it is up to `maximum` (99 by default), then the maximum and a plus.
 *
 * @example
 * indicatorText(120); // "99+"
 * indicatorText(12, 9); // "9+"
 */
export function indicatorText(count: number, maximum = MAXIMUM): string {
  return count > maximum ? `${maximum}+` : String(count);
}

/**
 * An indicator: a little mark over a corner or an edge of any piece (a box, a button, an avatar…), centered on any
 * place along each axis (`horizontal`, `vertical`: every position of the interface, logical ones following the reading
 * direction, per breakpoint too), the end of the end by default. With nothing inside it is a dot half its size's
 * height; it can hold a count (99+ past its `maximum`; a count of 0 hides it unless `showZero`) or any short content. Its drawn content is never heard: its
 * `label`, visually hidden, is heard with a host named by its content; a host named by `aria-label` says it there.
 * It pops in, unless motion is reduced. It builds on Box: every base property works and wins over its defaults
 * (a small, filled, active `span` in its host's color: `inherit`, what its host hands down, its color or the text on
 * its fill, so it always shows). Its host must be positioned (every box is): the easiest way is a box's
 * `indicator` property, which every piece built on Box takes.
 *
 * @example
 * <Button square icon="mail" aria-label="Inbox, 3 unread" indicator={{ count: 3 }} />
 * <Avatar name="Ana" indicator={{ color: "success", label: "Online", vertical: "start" }} />
 * <Button icon="mail" indicator={{ count: 0, showZero: true }}>Inbox</Button>
 */
export function Indicator({
  count,
  maximum,
  showZero = false,
  label,
  horizontal,
  vertical,
  children,
  className,
  ...base
}: IndicatorProperties) {
  const content = count === undefined ? children : indicatorText(count, maximum);
  const empty = content === undefined || content === null || content === false || content === "";
  const dot = empty && base.icon === undefined && base.prefix === undefined && base.suffix === undefined;
  // A count of none: nothing to tell, unless asked to show it.
  if (count === 0 && !showZero) return null;
  return (
    <Box
      as="span"
      variant="filled"
      color="inherit"
      state="active"
      size="small"
      {...defined(base)}
      {...responsiveAttributes("data-indicator-horizontal", horizontal, "end")}
      {...responsiveAttributes("data-indicator-vertical", vertical, "end")}
      data-indicator=""
      {...(dot && { "data-dot": "" })}
      {...(label === undefined && { "aria-hidden": "true" })}
      className={classNames(
        styles.indicator,
        dot ? styles.dot : base.padding === undefined && styles.padded,
        className,
      )}
    >
      {!empty && (
        <span aria-hidden="true" data-indicator-content="">
          {content}
        </span>
      )}
      {label !== undefined && (
        <span className={styles.label} data-indicator-label="">
          {label}
        </span>
      )}
    </Box>
  );
}
