import type { ChartDirection, ChartFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/**
 * Whether a direction runs across (left to right or right to left) rather than down or up.
 *
 * @example
 * isHorizontalFlow("right-to-left"); // true
 */
export function isHorizontalFlow(direction: ChartDirection): boolean {
  return direction === "left-to-right" || direction === "right-to-left";
}

/**
 * A chart's direction resolved: the one given, laid out as it says; none, the chart's own (`fallback`) laid out left
 * to right and following the reading direction (mirrored where the text runs right to left). Categories running down
 * or up follow it too: their values grow from where the text starts.
 *
 * @example
 * chartFlow(undefined, "left-to-right"); // { direction: "left-to-right", follows: true }
 * chartFlow("right-to-left", "left-to-right"); // { direction: "right-to-left", follows: false }
 */
export function chartFlow(direction: ChartDirection | undefined, fallback: ChartDirection): ChartFlow {
  const resolved = direction ?? fallback;
  return { direction: resolved, follows: direction === undefined || !isHorizontalFlow(resolved) };
}

/**
 * A direction, or a direction per breakpoint, at a viewport's width: the widest breakpoint it reaches, else the base;
 * the base without a width (a chart waits for its width instead, showing its loading state).
 *
 * @example
 * directionAt({ base: "left-to-right", 960: "top-to-bottom" }, 1200); // "top-to-bottom"
 */
export function directionAt(
  direction: Responsive<ChartDirection> | undefined,
  width: number | undefined,
): ChartDirection | undefined {
  if (typeof direction !== "object") return direction;
  const { base, ...breakpoints } = direction;
  const reached = Object.keys(breakpoints)
    .map(Number)
    .filter((breakpoint) => width !== undefined && breakpoint <= width)
    .sort((first, second) => second - first)[0];
  return reached === undefined ? base : breakpoints[reached];
}
