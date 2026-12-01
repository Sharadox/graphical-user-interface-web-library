import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type {
  ChartInteraction,
  ChartMarkStatus,
} from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";

/** Marks that focus their whole series with their item: a line chart's. */
const BY_SERIES = new Set(["point", "line", "area"]);

/**
 * A series' status (a legend swatch's): `self` while its legend entry is hovered or one of its items is reached,
 * `other` while another series is, `rest` while nothing is.
 *
 * @example
 * groupStatus(1, { entry: 1 }); // "self"
 */
export function groupStatus(group: number, { active, activeGroup, entry }: ChartInteraction): ChartMarkStatus {
  if (active === undefined && entry === undefined) return "rest";
  return group === (entry ?? activeGroup) ? "self" : "other";
}

/**
 * A mark's status, the same for every renderer: `hover` while the pointer or the keyboard is on its item; else, while
 * anything is, `self` or `other`. A bar or a slice is `self` alone (or with its series while its legend entry is
 * hovered); a line chart's point, line and area with their whole series.
 *
 * @example
 * markStatus(mark, { active: 3, activeGroup: 1 }); // "hover", "self", "other" or "rest"
 */
export function markStatus(mark: ChartMark, interaction: ChartInteraction): ChartMarkStatus {
  const { active, entry } = interaction;
  if (mark.item !== undefined && mark.item === active) return "hover";
  if (BY_SERIES.has(mark.role)) return groupStatus(mark.group, interaction);
  if (active === undefined && entry === undefined) return "rest";
  return mark.group === entry ? "self" : "other";
}
