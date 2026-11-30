import type { IconName } from "@sharadox/icon-web-library/icon/type";

/** The role colors' icons: any other color has none. */
const ICONS = new Map<string, IconName>([
  ["success", "success"],
  ["information", "information"],
  ["warn", "warning"],
  ["error", "error"],
]);

/** The colors whose message can't wait: read out at once, interrupting. */
const URGENT = new Set(["warn", "error"]);

/**
 * The icon a message in a color shows (a notification, an alert): the role colors keep theirs (`success`,
 * `information` and `error` the icons of their names, `warn` a warning); any other color, and none (index), shows none.
 *
 * @example
 * colorIcon("success"); // "success"
 * colorIcon("brand"); // undefined
 */
export function colorIcon(color: string | undefined): IconName | undefined {
  return ICONS.get(color ?? "");
}

/**
 * The role a message in a color takes for assistive technology: `alert` (read out at once) for `warn` and `error`,
 * `status` (polite) for every other color and none.
 *
 * @example
 * <div role={colorRole(color)}>…</div>
 */
export function colorRole(color: string | undefined): "alert" | "status" {
  return URGENT.has(color ?? "") ? "alert" : "status";
}
