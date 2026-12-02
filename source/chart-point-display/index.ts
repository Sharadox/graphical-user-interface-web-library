import type { ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartPointDisplay } from "@sharadox/graphical-user-interface-web-library/chart-point-display/type";

/**
 * Whether a chart's dots show at rest, from their laid-out places (so the same in every renderer and every
 * direction): `always` and `never` decide alone; `automatic` shows them unless two neighbors along any one line sit
 * closer than a dot's own size (its diameter, `2 × radius`) along the way the categories run (`along`: `x` across,
 * `y` down or up), then hides them all; a steep line's dots crowd as much as a flat one's, and points of different
 * lines meeting never count. The point hovered or reached shows its dot whatever this says.
 *
 * @example
 * pointsShown("automatic", [[{ x: 0, y: 0 }, { x: 4, y: 30 }]], 3, "x"); // false: 4 apart across, dots 6 wide
 */
export function pointsShown(
  display: ChartPointDisplay,
  lines: readonly (readonly ChartPoint[])[],
  radius: number,
  along: "x" | "y",
): boolean {
  if (display !== "automatic") return display === "always";
  const diameter = 2 * radius;
  return lines.every((line) =>
    line.every((point, index) => index === 0 || Math.abs(point[along] - line[index - 1]![along]) >= diameter),
  );
}
