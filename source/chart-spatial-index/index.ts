import { shapeBounds, shapeContains } from "@sharadox/graphical-user-interface-web-library/chart-geometry";
import type { ChartItem, ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartSpatialIndex } from "@sharadox/graphical-user-interface-web-library/chart-spatial-index/type";

/** The smallest cell of the index, in pixels. */
const SMALLEST_CELL = 8;

/**
 * Indexes a chart's items by where they are, in a grid of cells over the drawing (about one item per cell), so the
 * pointer finds its item by looking only around it: a box or a slice by holding the pointer (the last drawn wins
 * where they overlap), a point (a circle) as the nearest one to the pointer, anywhere or within `reach` pixels.
 *
 * @example
 * chartSpatialIndex(model.items, 480, 256).find({ x: 120, y: 80 }); // 3
 */
export function chartSpatialIndex(
  items: readonly ChartItem[],
  width: number,
  height: number,
  reach = Infinity,
): ChartSpatialIndex {
  const cell = Math.max(SMALLEST_CELL, Math.ceil(Math.sqrt((width * height) / Math.max(1, items.length))));
  const columns = Math.max(1, Math.ceil(width / cell));
  const rows = Math.max(1, Math.ceil(height / cell));
  const column = (x: number) => Math.min(columns - 1, Math.max(0, Math.floor(x / cell)));
  const row = (y: number) => Math.min(rows - 1, Math.max(0, Math.floor(y / cell)));
  const holders: number[][] = Array.from({ length: columns * rows }, () => []);
  const points: number[][] = Array.from({ length: columns * rows }, () => []);
  items.forEach(({ target }, index) => {
    if (target.kind === "circle") {
      points[row(target.y) * columns + column(target.x)]!.push(index);
      return;
    }
    const { left, top, right, bottom } = shapeBounds(target);
    for (let y = row(top); y <= row(bottom); y++)
      for (let x = column(left); x <= column(right); x++) holders[y * columns + x]!.push(index);
  });
  const nearest = (point: ChartPoint) => {
    const [x, y] = [column(point.x), row(point.y)];
    // How far outside the grid the point is: the ring search starts there.
    const outside = Math.max(0, -point.x, point.x - width, -point.y, point.y - height);
    let best: number | undefined;
    let distance = reach;
    for (let ring = 0; ring < Math.max(columns, rows); ring++) {
      // Every point in this ring or beyond is at least this far away.
      const least = Math.max(outside, (ring - 1) * cell);
      if ((best !== undefined && distance <= least) || least > reach) break;
      for (let row = y - ring; row <= y + ring; row++)
        for (let column = x - ring; column <= x + ring; column++) {
          const edge = Math.max(Math.abs(row - y), Math.abs(column - x)) === ring;
          if (!edge || row < 0 || column < 0 || row >= rows || column >= columns) continue;
          for (const index of points[row * columns + column]!) {
            const { x: px, y: py } = items[index]!.target;
            const away = Math.hypot(px - point.x, py - point.y);
            if (away < distance) [best, distance] = [index, away];
          }
        }
    }
    return best;
  };
  return {
    find: (point) => {
      const inside = point.x >= 0 && point.y >= 0 && point.x <= width && point.y <= height;
      const holding = inside ? holders[row(point.y) * columns + column(point.x)]! : [];
      for (let index = holding.length - 1; index >= 0; index--)
        if (shapeContains(items[holding[index]!]!.target, point)) return holding[index];
      return nearest(point);
    },
  };
}
